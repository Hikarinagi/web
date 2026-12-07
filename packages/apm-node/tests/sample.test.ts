import { randomBytes } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

import {
  context,
  defaultTextMapSetter,
  ROOT_CONTEXT,
  SpanKind,
  SpanStatusCode,
  trace,
  TraceFlags,
  type Attributes,
  type Span,
  type SpanOptions,
} from '@opentelemetry/api'
import type { SdkLogRecord } from '@opentelemetry/sdk-logs'
import {
  AlwaysOffSampler,
  AlwaysOnSampler,
  BasicTracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
  type Sampler,
} from '@opentelemetry/sdk-trace-base'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { failSpan } from '../src/api'
import { EntryLogProcessor, EntryProcessor, EntryPropagator } from '../src/entry'
import { ATTR_OUTCOME, currentSpan, identify, markAborted, setSpanAttributes } from '../src/index'
import { countOperations, countPrisma, isCounting, type TracingHelper } from '../src/prisma'
import { localRoot } from '../src/root'
import {
  ATTR_CHILD_FAILURE,
  ATTR_CHILD_FAILURES,
  ATTR_PRISMA_DURATION,
  ATTR_PRISMA_OPERATIONS,
  ATTR_SAMPLE_FORCE,
  ATTR_SAMPLE_WEIGHT,
  HeadSampler,
  inSample,
  RootContextManager,
  RootProcessor,
  sampleWeight,
} from '../src/sample'
import { isThenable } from '../src/schedule'

const KEPT = '4bf92f3577b34da6a3ce929d0e0e000a'
const KEPT_TOO = '4bf92f3577b34da6a3ce929d0e0e003a'
const DROPPED = '4bf92f3577b34da6a3ce929d0e0e0001'
const DROPPED_TOO = '4bf92f3577b34da6a3ce929d0e0e0002'
const ROOT = 'GET /api/v3/galgames'

beforeAll(() => {
  context.setGlobalContextManager(new RootContextManager().enable())
})

afterAll(() => {
  context.disable()
})

function setup({
  rate = 0.1,
  root = new AlwaysOnSampler(),
}: { rate?: number; root?: Sampler } = {}) {
  const exporter = new InMemorySpanExporter()
  const weight = sampleWeight(rate)
  const tracer = new BasicTracerProvider({
    sampler: new HeadSampler(root, weight),
    spanProcessors: [
      new RootProcessor(weight),
      new EntryProcessor(),
      new SimpleSpanProcessor(exporter),
    ],
  }).getTracer('test')
  const remote = (traceId: string, traceFlags = TraceFlags.SAMPLED) =>
    trace.setSpanContext(ROOT_CONTEXT, {
      traceId,
      spanId: '00f067aa0ba902b7',
      traceFlags,
      isRemote: true,
    })
  const start = (traceId: string, options: SpanOptions = {}, flags?: TraceFlags) => {
    const parent = remote(traceId, flags)
    const span = tracer.startSpan(ROOT, { kind: SpanKind.SERVER, ...options }, parent)
    return { span, scope: trace.setSpan(parent, span) }
  }
  const serve = (traceId: string, fn: (root: Span) => void, options: SpanOptions = {}) => {
    const { span, scope } = start(traceId, options)
    context.with(scope, () => fn(span))
    span.end()
    return span
  }
  const within = <T>(
    name: string,
    fn: (span: Span) => T,
    kind = SpanKind.INTERNAL,
    attributes: Attributes = {},
  ): T =>
    tracer.startActiveSpan(name, { kind, attributes }, span => {
      try {
        return fn(span)
      } finally {
        span.end()
      }
    })
  const spans = () => exporter.getFinishedSpans()
  const names = () => spans().map(span => span.name)
  const find = (name: string) => spans().find(span => span.name === name)
  const weightOf = (name: string) => find(name)?.attributes[ATTR_SAMPLE_WEIGHT]
  return { tracer, start, serve, within, spans, names, find, weightOf }
}

describe('child sampling decision', () => {
  it('uses fixed trace ids that the hash keeps and drops at one in ten', () => {
    expect(inSample(KEPT, 10)).toBe(true)
    expect(inSample(KEPT_TOO, 10)).toBe(true)
    expect(inSample(DROPPED, 10)).toBe(false)
    expect(inSample(DROPPED_TOO, 10)).toBe(false)
  })

  it('keeps about one in N trace ids', () => {
    let kept = 0
    for (let i = 0; i < 40_000; i += 1) {
      if (inSample(randomBytes(16).toString('hex'), 10)) kept += 1
    }
    expect(kept / 40_000).toBeGreaterThan(0.09)
    expect(kept / 40_000).toBeLessThan(0.11)
  })

  it('turns rates into whole weights and treats anything outside (0, 1) as 1', () => {
    expect(sampleWeight(0.1)).toBe(10)
    expect(sampleWeight(1 / 3)).toBe(3)
    for (const rate of [undefined, 1, 0, -1, 2, Number.NaN]) expect(sampleWeight(rate)).toBe(1)
  })

  it('gives every local root of a trace the same decision in every process', () => {
    const traceIds = Array.from({ length: 200 }, () => randomBytes(16).toString('hex'))
    const run = () => {
      const { serve, within, names } = setup()
      for (const traceId of traceIds) {
        serve(traceId, () => within(`first ${traceId}`, () => undefined))
        serve(traceId, () => within(`second ${traceId}`, () => undefined))
      }
      return names().filter(name => name !== ROOT)
    }
    const first = run()
    expect(run()).toEqual(first)
    expect(first).toEqual(
      traceIds
        .filter(traceId => inSample(traceId, 10))
        .flatMap(traceId => [`first ${traceId}`, `second ${traceId}`]),
    )
  })
})

describe('head sampler', () => {
  it('records the children of a sampled root with the weight and the root without one', () => {
    const { serve, within, names, weightOf } = setup()
    serve(KEPT, () =>
      within('graphql.execute', () =>
        within(
          'prisma:client:db_query',
          span => expect(span.isRecording()).toBe(true),
          SpanKind.CLIENT,
        ),
      ),
    )
    expect(names()).toEqual(['prisma:client:db_query', 'graphql.execute', ROOT])
    expect(weightOf('graphql.execute')).toBe(10)
    expect(weightOf('prisma:client:db_query')).toBe(10)
    expect(weightOf(ROOT)).toBeUndefined()
  })

  it('records every child of a forced root without a weight', () => {
    const { serve, within, names, weightOf } = setup()
    serve(DROPPED, () => within('graphql.execute', () => within('query', () => undefined)), {
      attributes: { [ATTR_SAMPLE_FORCE]: true },
    })
    expect(names()).toEqual(['query', 'graphql.execute', ROOT])
    expect(weightOf('query')).toBeUndefined()
    expect(weightOf('graphql.execute')).toBeUndefined()
  })

  it('records the root of an unsampled request and none of its plain children', () => {
    const { serve, within, names, find } = setup()
    serve(DROPPED, () =>
      within('request', request => {
        expect(request.isRecording()).toBe(false)
        within('prisma:client:operation', span => expect(span.isRecording()).toBe(false))
        within('get', () => undefined, SpanKind.CLIENT, { 'db.system.name': 'redis' })
      }),
    )
    expect(names()).toEqual([ROOT])
    expect(find(ROOT)!.attributes[ATTR_SAMPLE_WEIGHT]).toBeUndefined()
  })

  it('adds no prisma attributes to roots while prisma is not counted', () => {
    const { serve, find } = setup()
    expect(isCounting()).toBe(false)
    serve(DROPPED, () => undefined)
    expect(find(ROOT)!.attributes[ATTR_PRISMA_OPERATIONS]).toBeUndefined()
    expect(find(ROOT)!.attributes[ATTR_PRISMA_DURATION]).toBeUndefined()
  })

  it('still records the spans that carry the trace to other processes, however deep', () => {
    const { serve, within, names, find, weightOf } = setup()
    let carrier: Span | undefined
    const root = serve(DROPPED, () =>
      within('request', () =>
        within('resolve', () => {
          within('GET', span => (carrier = span), SpanKind.CLIENT, { 'http.request.method': 'GET' })
          within('add manga-locate', () => undefined, SpanKind.PRODUCER)
          within('process manga-locate', () => undefined, SpanKind.CONSUMER)
          within('inner server', () => undefined, SpanKind.SERVER)
          within('db', () => undefined, SpanKind.CLIENT)
        }),
      ),
    )
    expect(names()).toEqual([
      'GET',
      'add manga-locate',
      'process manga-locate',
      'inner server',
      ROOT,
    ])
    for (const name of ['GET', 'add manga-locate', 'process manga-locate', 'inner server']) {
      expect(weightOf(name)).toBeUndefined()
    }
    expect(carrier!.spanContext().traceId).toBe(DROPPED)
    expect(carrier!.spanContext().traceFlags).toBe(TraceFlags.SAMPLED)
    expect(find('GET')!.attributes['hikari.entry']).toBe('http')
    expect(find('GET')!.attributes['hikari.entry_name']).toBe(
      find(ROOT)!.attributes['hikari.entry_name'],
    )
    expect(root.spanContext().traceId).toBe(DROPPED)
  })

  it('records carriers in sampled requests without a weight', () => {
    const { serve, within, weightOf } = setup()
    serve(KEPT, () =>
      within('resolve', () => {
        within('GET', () => undefined, SpanKind.CLIENT, { 'http.request.method': 'GET' })
        within('query', () => undefined, SpanKind.CLIENT)
      }),
    )
    expect(weightOf('GET')).toBeUndefined()
    expect(weightOf('query')).toBe(10)
    expect(weightOf('resolve')).toBe(10)
  })

  it('drops everything below a root the trace sampler or the remote caller dropped', () => {
    const remoteDrop = setup()
    const { span, scope } = remoteDrop.start(KEPT, {}, TraceFlags.NONE)
    expect(span.isRecording()).toBe(false)
    context.with(scope, () => {
      remoteDrop.within('GET', inner => expect(inner.isRecording()).toBe(false), SpanKind.CLIENT, {
        'http.request.method': 'GET',
      })
    })
    span.end()
    expect(remoteDrop.names()).toEqual([])

    const headDrop = setup({ root: new AlwaysOffSampler() })
    const local = headDrop.tracer.startSpan('schedule Sweeper.run')
    expect(local.isRecording()).toBe(false)
    context.with(trace.setSpan(ROOT_CONTEXT, local), () => {
      headDrop.within(
        'add queue',
        inner => expect(inner.isRecording()).toBe(false),
        SpanKind.PRODUCER,
      )
    })
    local.end()
    expect(headDrop.names()).toEqual([])
  })

  it('records every child without a weight at rate 1', () => {
    const { serve, within, names, weightOf } = setup({ rate: 1 })
    serve(DROPPED, () => within('resolve', () => within('query', () => undefined, SpanKind.CLIENT)))
    expect(names()).toEqual(['query', 'resolve', ROOT])
    expect(weightOf('query')).toBeUndefined()
  })

  it('follows a remote parent that sampled the trace', () => {
    const { start } = setup()
    const { span } = start(DROPPED)
    expect(span.isRecording()).toBe(true)
    span.end()
  })
})

describe('local root', () => {
  it('travels with the context of its request and gives way to a new trace', () => {
    const { serve, within, tracer } = setup()
    expect(localRoot()).toBeUndefined()
    const root = serve(DROPPED, served => {
      expect(localRoot()?.span).toBe(served)
      within('request', () => {
        expect(localRoot()?.span).toBe(served)
        const fresh = tracer.startSpan('schedule Sweeper.run', { root: true })
        context.with(trace.setSpan(context.active(), fresh), () => {
          expect(localRoot()?.span).toBe(fresh)
        })
        fresh.end()
        expect(localRoot()?.span).toBe(served)
      })
    })
    expect(root.spanContext().traceId).toBe(DROPPED)
    expect(localRoot()).toBeUndefined()
  })
})

describe('request-level writes', () => {
  it('counts a failure below an unrecorded child on the root without failing the root', () => {
    const { serve, within, find } = setup()
    serve(DROPPED, () =>
      within('request', () =>
        within('resolve', () => {
          failSpan(new Error('HTTP 400 invalid_grant'), { 'bangumi.stage': 'refresh' })
          failSpan(new Error('second failure'))
          setSpanAttributes({ 'hikari.biz_code': 'AUTH_FORBIDDEN', 'hikari.field_errors': 'a:b' })
          identify(42)
          markAborted()
        }),
      ),
    )
    const root = find(ROOT)!
    expect(root.status.code).toBe(SpanStatusCode.UNSET)
    expect(root.events).toEqual([])
    expect(root.attributes['bangumi.stage']).toBeUndefined()
    expect(root.attributes[ATTR_CHILD_FAILURES]).toBe(2)
    expect(root.attributes[ATTR_CHILD_FAILURE]).toBe('HTTP 400 invalid_grant')
    expect(root.attributes['hikari.biz_code']).toBeUndefined()
    expect(root.attributes['hikari.request.biz_code']).toBe('AUTH_FORBIDDEN')
    expect(root.attributes['hikari.field_errors']).toBe('a:b')
    expect(root.attributes['user.id']).toBe('42')
    expect(root.attributes[ATTR_OUTCOME]).toBe('aborted')
  })

  it('fails the recorded child of a sampled request and only counts it on the root', () => {
    const { serve, within, find } = setup()
    serve(KEPT, root =>
      within('resolve', resolve => {
        expect(currentSpan()).toBe(resolve)
        failSpan(new Error('boom'), { 'bangumi.stage': 'refresh' })
        setSpanAttributes({ 'hikari.biz_code': 'COMMON_INTERNAL_ERROR' })
        expect(currentSpan()).not.toBe(root)
      }),
    )
    const resolve = find('resolve')!
    expect(resolve.status).toEqual({ code: SpanStatusCode.ERROR, message: 'boom' })
    expect(resolve.events.map(event => event.name)).toEqual(['exception'])
    expect(resolve.attributes['bangumi.stage']).toBe('refresh')
    expect(resolve.attributes['hikari.biz_code']).toBe('COMMON_INTERNAL_ERROR')
    const root = find(ROOT)!
    expect(root.status.code).toBe(SpanStatusCode.UNSET)
    expect(root.attributes[ATTR_CHILD_FAILURES]).toBe(1)
    expect(root.attributes[ATTR_CHILD_FAILURE]).toBe('boom')
    expect(root.attributes['hikari.biz_code']).toBeUndefined()
    expect(root.attributes['hikari.request.biz_code']).toBe('COMMON_INTERNAL_ERROR')
  })

  it('fails the root and keeps the biz code on it when the root itself is active', () => {
    const { serve, find } = setup()
    serve(DROPPED, () => {
      failSpan(new Error('upstream 502'))
      setSpanAttributes({ 'hikari.biz_code': 'COMMON_SERVICE_UNAVAILABLE' })
    })
    const root = find(ROOT)!
    expect(root.status).toEqual({ code: SpanStatusCode.ERROR, message: 'upstream 502' })
    expect(root.attributes['hikari.biz_code']).toBe('COMMON_SERVICE_UNAVAILABLE')
    expect(root.attributes['hikari.request.biz_code']).toBeUndefined()
    expect(root.attributes[ATTR_CHILD_FAILURES]).toBeUndefined()
  })

  it('hands the root to code that asks for the current span below an unrecorded child', () => {
    const { serve, within } = setup()
    serve(DROPPED, root => within('request', () => expect(currentSpan()).toBe(root)))
  })

  it('propagates the root instead of an unrecorded child', () => {
    const { serve, within } = setup()
    const carrier: Record<string, string> = {}
    const root = serve(DROPPED, () =>
      within('request', () =>
        new EntryPropagator('hikari-api').inject(context.active(), carrier, defaultTextMapSetter),
      ),
    )
    expect(carrier.traceparent).toBe(`00-${DROPPED}-${root.spanContext().spanId}-01`)
    expect(carrier.baggage).toContain('hikari.caller=hikari-api')
    expect(carrier.baggage).toContain('hikari.caller_name=GET')
  })

  it('stamps logs written below an unrecorded child with the entry block of the root', () => {
    const { serve, within } = setup()
    const record = {
      attributes: {} as Record<string, unknown>,
      setAttribute(key: string, value: unknown) {
        this.attributes[key] = value
      },
    }
    serve(DROPPED, () =>
      within('request', () => {
        identify(7)
        new EntryLogProcessor().onEmit(record as unknown as SdkLogRecord, context.active())
      }),
    )
    expect(record.attributes).toMatchObject({ 'hikari.entry': 'http', 'user.id': '7' })
  })
})

describe('prisma operations', () => {
  function prismaOf(tracer: ReturnType<typeof setup>['tracer']) {
    const helper: TracingHelper = {
      runInChildSpan: vi.fn((options, callback) => {
        const name = typeof options === 'string' ? options : options.name
        return tracer.startActiveSpan(`prisma:client:${name}`, span => {
          const result = callback(span)
          if (!isThenable(result)) {
            span.end()
            return result
          }
          return Promise.resolve(result).finally(() => span.end())
        })
      }),
    }
    const prisma = countOperations(helper)
    const query = (fail = false) =>
      prisma.runInChildSpan({ name: 'operation' }, () =>
        prisma.runInChildSpan({ name: 'db_query' }, async () => {
          await delay(5)
          if (fail) throw new Error('unique constraint')
          return 'row'
        }),
      )
    return { helper, query }
  }

  it('wraps each registered prisma helper once and starts counting', () => {
    const original: TracingHelper = { runInChildSpan: (_options, callback) => callback() }
    const holder = { helper: original }
    const other = { helper: original }
    const scope: Record<string, unknown> = {
      PRISMA_INSTRUMENTATION: holder,
      V7_PRISMA_INSTRUMENTATION: holder,
      SOMETHING_ELSE: other,
    }
    countPrisma({})
    expect(isCounting()).toBe(false)
    countPrisma(scope)
    const wrapped = holder.helper
    expect(wrapped).not.toBe(original)
    expect(Object.getPrototypeOf(wrapped)).toBe(original)
    expect(other.helper).toBe(original)
    countPrisma(scope)
    expect(holder.helper).toBe(wrapped)
    expect(isCounting()).toBe(true)
  })

  it('counts the operations of an unsampled request on its root without creating spans', async () => {
    const { tracer, start, names, find } = setup()
    const { helper, query } = prismaOf(tracer)
    const { span, scope } = start(DROPPED)
    await context.with(scope, async () => {
      await expect(query()).resolves.toBe('row')
      await query()
      await expect(query(true)).rejects.toThrow('unique constraint')
    })
    span.end()
    expect(helper.runInChildSpan).not.toHaveBeenCalled()
    expect(names()).toEqual([ROOT])
    expect(find(ROOT)!.attributes[ATTR_PRISMA_OPERATIONS]).toBe(3)
    expect(find(ROOT)!.attributes[ATTR_PRISMA_DURATION]).toBeGreaterThanOrEqual(12)
  })

  it('records the spans of a sampled request and still counts its operations', async () => {
    const { tracer, start, names, find, weightOf } = setup()
    const { helper, query } = prismaOf(tracer)
    const { span, scope } = start(KEPT)
    await context.with(scope, () => query())
    span.end()
    expect(helper.runInChildSpan).toHaveBeenCalledTimes(2)
    expect(names()).toEqual(['prisma:client:db_query', 'prisma:client:operation', ROOT])
    expect(weightOf('prisma:client:operation')).toBe(10)
    expect(find(ROOT)!.attributes[ATTR_PRISMA_OPERATIONS]).toBe(1)
  })

  it('leaves operations outside a request to the instrumentation and adds nothing', async () => {
    const { tracer, names, find } = setup({ rate: 1 })
    const { helper, query } = prismaOf(tracer)
    await query()
    expect(helper.runInChildSpan).toHaveBeenCalledTimes(2)
    expect(names()).toEqual(['prisma:client:db_query', 'prisma:client:operation'])
    expect(find('prisma:client:operation')!.attributes[ATTR_PRISMA_OPERATIONS]).toBeUndefined()
  })

  it('reports zero operations on a root without any once prisma is counted', () => {
    const { serve, find } = setup()
    serve(DROPPED, () => undefined)
    expect(find(ROOT)!.attributes[ATTR_PRISMA_OPERATIONS]).toBe(0)
    expect(find(ROOT)!.attributes[ATTR_PRISMA_DURATION]).toBe(0)
  })
})

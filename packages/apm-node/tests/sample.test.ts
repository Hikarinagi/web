import { randomBytes } from 'node:crypto'

import {
  ROOT_CONTEXT,
  SpanKind,
  SpanStatusCode,
  trace,
  TraceFlags,
  type Attributes,
  type Context,
  type Span,
} from '@opentelemetry/api'
import {
  BasicTracerProvider,
  InMemorySpanExporter,
  SamplingDecision,
  SimpleSpanProcessor,
  TraceIdRatioBasedSampler,
  type ReadableSpan,
  type SpanProcessor,
} from '@opentelemetry/sdk-trace-base'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ATTR_SAMPLE_WEIGHT,
  ChildSampleProcessor,
  inSample,
  type ChildSampleOptions,
} from '../src/sample'

const KEPT = '4bf92f3577b34da6a3ce929d0e0e000a'
const KEPT_TOO = '4bf92f3577b34da6a3ce929d0e0e003a'
const DROPPED = '4bf92f3577b34da6a3ce929d0e0e0001'
const DROPPED_TOO = '4bf92f3577b34da6a3ce929d0e0e0002'
const ROOT = 'GET /api/v3/galgames'

interface RootOptions {
  name?: string
  kind?: SpanKind
  startTime?: number
}

function setup(options: ChildSampleOptions = {}, inner?: SpanProcessor) {
  const exporter = new InMemorySpanExporter()
  const processor = new ChildSampleProcessor(inner ?? new SimpleSpanProcessor(exporter), options)
  const tracer = new BasicTracerProvider({ spanProcessors: [processor] }).getTracer('test')
  const remote = (traceId: string): Context =>
    trace.setSpanContext(ROOT_CONTEXT, {
      traceId,
      spanId: '00f067aa0ba902b7',
      traceFlags: TraceFlags.SAMPLED,
      isRemote: true,
    })
  const root = (
    traceId: string,
    { name = ROOT, kind = SpanKind.SERVER, startTime }: RootOptions = {},
  ) => tracer.startSpan(name, { kind, startTime }, remote(traceId))
  const child = (
    parent: Span,
    name = 'prisma:client:db_query',
    kind = SpanKind.CLIENT,
    attributes: Attributes = {},
  ) => tracer.startSpan(name, { kind, attributes }, trace.setSpan(ROOT_CONTEXT, parent))
  const exported = () => exporter.getFinishedSpans().map(span => span.name)
  const weightOf = (name: string) =>
    exporter.getFinishedSpans().find(span => span.name === name)?.attributes[ATTR_SAMPLE_WEIGHT]
  return { exporter, processor, tracer, root, child, exported, weightOf }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('child sampling decision', () => {
  it('uses fixed trace ids that the hash keeps and drops at one in ten', () => {
    expect(inSample(KEPT, 10)).toBe(true)
    expect(inSample(KEPT_TOO, 10)).toBe(true)
    expect(inSample(DROPPED, 10)).toBe(false)
    expect(inSample(DROPPED_TOO, 10)).toBe(false)
  })

  it('keeps about one in N trace ids, independent of the head sampler', () => {
    const head = new TraceIdRatioBasedSampler(0.5)
    let total = 0
    let kept = 0
    let headTotal = 0
    let headKept = 0
    for (let i = 0; i < 40_000; i += 1) {
      const traceId = randomBytes(16).toString('hex')
      const inChild = inSample(traceId, 10)
      total += 1
      if (inChild) kept += 1
      if (
        head.shouldSample(ROOT_CONTEXT, traceId).decision === SamplingDecision.RECORD_AND_SAMPLED
      ) {
        headTotal += 1
        if (inChild) headKept += 1
      }
    }
    expect(kept / total).toBeGreaterThan(0.09)
    expect(kept / total).toBeLessThan(0.11)
    expect(headKept / headTotal).toBeGreaterThan(0.09)
    expect(headKept / headTotal).toBeLessThan(0.11)
  })

  it('gives the same trace id the same decision in every process', () => {
    const traceIds = Array.from({ length: 200 }, () => randomBytes(16).toString('hex'))
    const run = () => {
      const { root, child, exported } = setup({ rate: 0.1 })
      for (const traceId of traceIds) {
        const server = root(traceId)
        child(server, `child ${traceId}`).end()
        server.end()
      }
      return exported().filter(name => name.startsWith('child '))
    }
    const first = run()
    expect(run()).toEqual(first)
    expect(first).toEqual(
      traceIds.filter(traceId => inSample(traceId, 10)).map(traceId => `child ${traceId}`),
    )
  })
})

describe('child sample processor', () => {
  it('passes everything straight through at rate 1', async () => {
    const inner = {
      onStart: vi.fn(),
      onEnd: vi.fn(),
      forceFlush: vi.fn(() => Promise.resolve()),
      shutdown: vi.fn(() => Promise.resolve()),
    }
    const { root, child, processor } = setup({}, inner)
    const server = root(DROPPED)
    const query = child(server)
    query.end()
    expect(inner.onEnd).toHaveBeenCalledTimes(1)
    expect(inner.onEnd.mock.calls[0]![0]).toBe(query)
    server.end()
    expect(inner.onStart).toHaveBeenCalledTimes(2)
    expect(inner.onEnd).toHaveBeenCalledTimes(2)
    expect(inner.onEnd.mock.calls.every(([span]) => !(ATTR_SAMPLE_WEIGHT in span.attributes))).toBe(
      true,
    )
    expect(processor['owners'].size).toBe(0)
    expect(processor['pending'].size).toBe(0)
    await processor.forceFlush()
    await processor.shutdown()
    expect(inner.forceFlush).toHaveBeenCalledTimes(1)
    expect(inner.shutdown).toHaveBeenCalledTimes(1)
  })

  it('treats rates that are not in (0, 1] as 1', () => {
    for (const rate of [0, -1, 2, Number.NaN]) {
      const { root, child, exported } = setup({ rate })
      const server = root(DROPPED)
      child(server).end()
      expect(exported()).toEqual(['prisma:client:db_query'])
      server.end()
    }
  })

  it('buffers children until their local root ends and weights the ones it keeps', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    const server = root(KEPT)
    const operation = child(server, 'prisma:client:operation', SpanKind.INTERNAL)
    child(operation, 'a').end()
    child(operation, 'b').end()
    operation.end()
    expect(exported()).toEqual([])
    server.end()
    expect(exported()).toEqual([ROOT, 'a', 'b', 'prisma:client:operation'])
    for (const name of ['a', 'b', 'prisma:client:operation']) expect(weightOf(name)).toBe(10)
    expect(weightOf(ROOT)).toBeUndefined()
  })

  it('drops the children of a plain root the hash leaves out and still exports the root', () => {
    const { root, child, exported } = setup({ rate: 0.1 })
    const server = root(DROPPED)
    child(server).end()
    server.end()
    expect(exported()).toEqual([ROOT])
  })

  it('exports a root without a parent unchanged', () => {
    const { tracer, exported, weightOf } = setup({ rate: 0.1 })
    tracer.startSpan('schedule Sweeper.run').end()
    expect(exported()).toEqual(['schedule Sweeper.run'])
    expect(weightOf('schedule Sweeper.run')).toBeUndefined()
  })

  it('always exports server and consumer spans under a local parent', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    const server = root(DROPPED, { kind: SpanKind.INTERNAL })
    child(server, 'inner server', SpanKind.SERVER).end()
    child(server, 'job', SpanKind.CONSUMER).end()
    child(server, 'query').end()
    server.end()
    expect(exported()).toEqual(['inner server', 'job', ROOT])
    expect(weightOf('job')).toBeUndefined()
  })

  it('always exports http client and producer spans, which parent roots in other processes', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    for (const traceId of [DROPPED, KEPT]) {
      const server = root(traceId)
      child(server, `fetch ${traceId}`, SpanKind.CLIENT, { 'http.request.method': 'GET' }).end()
      child(server, `enqueue ${traceId}`, SpanKind.PRODUCER).end()
      child(server, `query ${traceId}`).end()
      server.end()
    }
    expect(exported()).toEqual([
      `fetch ${DROPPED}`,
      `enqueue ${DROPPED}`,
      ROOT,
      `fetch ${KEPT}`,
      `enqueue ${KEPT}`,
      ROOT,
      `query ${KEPT}`,
    ])
    for (const traceId of [DROPPED, KEPT]) {
      expect(weightOf(`fetch ${traceId}`)).toBeUndefined()
      expect(weightOf(`enqueue ${traceId}`)).toBeUndefined()
    }
    expect(weightOf(`query ${KEPT}`)).toBe(10)
  })

  it('keeps every child with weight 1 when the root fails', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    const server = root(DROPPED)
    child(server, 'a').end()
    server.setStatus({ code: SpanStatusCode.ERROR })
    server.end()
    expect(exported()).toEqual([ROOT, 'a'])
    expect(weightOf('a')).toBeUndefined()
  })

  it('keeps every child with weight 1 when the root is slow', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1, keepSlowMs: 1000 })
    const start = Date.now()
    const slow = root(DROPPED, { name: 'slow', startTime: start })
    child(slow, 'slow child').end()
    slow.end(start + 1500)
    const quick = root(DROPPED_TOO, { name: 'quick', startTime: start })
    child(quick, 'quick child').end()
    quick.end(start + 900)
    expect(exported()).toEqual(['slow', 'slow child', 'quick'])
    expect(weightOf('slow child')).toBeUndefined()
  })

  it('keeps every child of a root with weight 1 once one of them fails', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    const server = root(DROPPED)
    child(server, 'before').end()
    const failed = child(server, 'failed')
    failed.setStatus({ code: SpanStatusCode.ERROR })
    failed.end()
    child(server, 'after').end()
    server.end()
    expect(exported()).toEqual(['before', 'failed', 'after', ROOT])
    for (const name of ['before', 'failed', 'after']) expect(weightOf(name)).toBeUndefined()
  })

  it('decides each local root of a trace on its own', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1, keepSlowMs: 1000 })
    const start = Date.now()
    const quick = root(KEPT, { name: 'quick', startTime: start })
    const slow = root(KEPT, { name: 'slow', startTime: start })
    child(quick, 'quick child').end()
    child(slow, 'slow early').end()
    quick.end(start + 100)
    expect(exported()).toEqual(['quick', 'quick child'])
    expect(weightOf('quick child')).toBe(10)
    child(slow, 'slow late').end()
    slow.end(start + 1500)
    expect(exported()).toEqual(['quick', 'quick child', 'slow', 'slow early', 'slow late'])
    expect(weightOf('slow early')).toBeUndefined()
    expect(weightOf('slow late')).toBeUndefined()

    const plain = root(DROPPED, { name: 'plain' })
    const broken = root(DROPPED, { name: 'broken' })
    child(plain, 'plain child').end()
    child(broken, 'broken child').end()
    const failing = child(broken, 'failing child')
    failing.setStatus({ code: SpanStatusCode.ERROR })
    failing.end()
    plain.end()
    broken.end()
    expect(exported().slice(5)).toEqual(['broken child', 'failing child', 'plain', 'broken'])
  })

  it('applies a root decision to its children that end after it', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    const kept = root(KEPT)
    const lateKept = child(kept, 'late kept')
    kept.end()
    lateKept.end()
    const dropped = root(DROPPED)
    const lateDropped = child(dropped, 'late dropped')
    dropped.end()
    lateDropped.end()
    const failed = root(DROPPED_TOO)
    const lateFailed = child(failed, 'late after failure')
    failed.setStatus({ code: SpanStatusCode.ERROR })
    failed.end()
    lateFailed.end()
    expect(exported().filter(name => name.startsWith('late'))).toEqual([
      'late kept',
      'late after failure',
    ])
    expect(weightOf('late kept')).toBe(10)
    expect(weightOf('late after failure')).toBeUndefined()
  })

  it('decides a child by the hash alone when its local root is unknown', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    for (const traceId of [KEPT, DROPPED]) {
      const failed = root(traceId)
      failed.setStatus({ code: SpanStatusCode.ERROR })
      failed.end()
      child(failed, `started late ${traceId}`).end()
    }
    expect(exported().filter(name => name.startsWith('started late'))).toEqual([
      `started late ${KEPT}`,
    ])
    expect(weightOf(`started late ${KEPT}`)).toBe(10)
  })

  it('exports a failed child of a dropped root with weight 1', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1 })
    const server = root(DROPPED)
    const late = child(server, 'late failure')
    child(server, 'quiet').end()
    server.end()
    late.setStatus({ code: SpanStatusCode.ERROR })
    late.end()
    expect(exported()).toEqual([ROOT, 'late failure'])
    expect(weightOf('late failure')).toBeUndefined()
  })

  it('releases the local root of every span once it ends', () => {
    const { root, child, processor } = setup({ rate: 0.1 })
    const server = root(KEPT)
    const operation = child(server, 'operation', SpanKind.INTERNAL)
    const queries = Array.from({ length: 50 }, (_, i) => child(operation, `query ${i}`))
    expect(processor['owners'].size).toBe(52)
    for (const query of queries) query.end()
    operation.end()
    expect(processor['owners'].size).toBe(1)
    server.end()
    expect(processor['owners'].size).toBe(0)
    expect(processor['pending'].size).toBe(0)
    expect(processor['buffered']).toBe(0)
  })

  it('caps the local roots it tracks for spans that never end', () => {
    const { root, child, processor } = setup({ rate: 0.1, maxOpen: 3 })
    const server = root(KEPT)
    for (let i = 0; i < 10; i += 1) child(server, `leaked ${i}`, SpanKind.INTERNAL)
    expect(processor['owners'].size).toBe(3)
  })

  it('decides a root early once it buffers its per-root cap', () => {
    const { root, child, exported, weightOf } = setup({ rate: 0.1, maxPerRoot: 3 })
    const server = root(KEPT)
    child(server, 'a').end()
    child(server, 'b').end()
    expect(exported()).toEqual([])
    child(server, 'c').end()
    expect(exported()).toEqual(['a', 'b', 'c'])
    child(server, 'd').end()
    server.setStatus({ code: SpanStatusCode.ERROR })
    server.end()
    expect(exported()).toEqual(['a', 'b', 'c', 'd', ROOT])
    for (const name of ['a', 'b', 'c', 'd']) expect(weightOf(name)).toBe(10)
  })

  it('decides the root that overflows the global buffer', () => {
    const { root, child, exported } = setup({ rate: 0.1, maxBuffered: 3 })
    const first = root(DROPPED, { name: 'first' })
    const second = root(KEPT, { name: 'second' })
    child(first, 'first a').end()
    child(first, 'first b').end()
    child(second, 'second a').end()
    expect(exported()).toEqual([])
    child(second, 'second b').end()
    expect(exported()).toEqual(['second a', 'second b'])
    first.setStatus({ code: SpanStatusCode.ERROR })
    first.end()
    expect(exported()).toEqual(['second a', 'second b', 'first', 'first a', 'first b'])
  })

  it('decides a root that stays open past the buffering age', () => {
    vi.useFakeTimers()
    const { root, child, exported, weightOf } = setup({ rate: 0.1, maxAgeMs: 5000 })
    const server = root(KEPT)
    child(server, 'a').end()
    vi.advanceTimersByTime(4000)
    expect(exported()).toEqual([])
    vi.advanceTimersByTime(2000)
    expect(exported()).toEqual(['a'])
    expect(weightOf('a')).toBe(10)
    child(server, 'b').end()
    server.end()
    expect(exported()).toEqual(['a', 'b', ROOT])
    expect(weightOf('b')).toBe(10)
  })

  it('forgets a root decision after a while and decides its last children by the hash', () => {
    vi.useFakeTimers()
    const { root, child, exported, weightOf } = setup({ rate: 0.1, rememberMs: 5000 })
    for (const traceId of [KEPT, DROPPED]) {
      const failed = root(traceId)
      const late = child(failed, `late ${traceId}`)
      failed.setStatus({ code: SpanStatusCode.ERROR })
      failed.end()
      vi.advanceTimersByTime(7000)
      late.end()
    }
    expect(exported().filter(name => name.startsWith('late'))).toEqual([`late ${KEPT}`])
    expect(weightOf(`late ${KEPT}`)).toBe(10)
  })

  it('decides and flushes everything buffered on flush and on shutdown', async () => {
    const ended: ReadableSpan[] = []
    const inner = {
      onStart: () => undefined,
      onEnd: (span: ReadableSpan) => ended.push(span),
      forceFlush: vi.fn(() => Promise.resolve()),
      shutdown: vi.fn(() => Promise.resolve()),
    }
    const { root, child, processor } = setup({ rate: 0.1 }, inner)
    const names = () => ended.map(span => span.name)
    const weightOf = (name: string) =>
      ended.find(span => span.name === name)?.attributes[ATTR_SAMPLE_WEIGHT]
    child(root(KEPT), 'flushed').end()
    child(root(DROPPED), 'dropped on flush').end()
    expect(names()).toEqual([])
    await processor.forceFlush()
    expect(inner.forceFlush).toHaveBeenCalledTimes(1)
    expect(names()).toEqual(['flushed'])
    expect(weightOf('flushed')).toBe(10)
    child(root(KEPT_TOO), 'on shutdown').end()
    expect(names()).toEqual(['flushed'])
    await processor.shutdown()
    expect(inner.shutdown).toHaveBeenCalledTimes(1)
    expect(names()).toEqual(['flushed', 'on shutdown'])
    expect(weightOf('on shutdown')).toBe(10)
  })
})

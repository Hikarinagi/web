import { createServer, type Server } from 'node:http'

import { context, ROOT_CONTEXT, SpanKind, trace, TraceFlags } from '@opentelemetry/api'
import { afterAll, describe, expect, it } from 'vitest'

import {
  ATTR_LOOP_DELAY_MAX,
  ATTR_LOOP_DELAY_P50,
  ATTR_LOOP_DELAY_P99,
  ATTR_LOOP_UTILIZATION,
  ATTR_SAMPLE_WEIGHT,
  EVENT_RUNTIME,
  startNodeTelemetry,
} from '../src/index'

const KEPT = '4bf92f3577b34da6a3ce929d0e0e000a'
const DROPPED = '4bf92f3577b34da6a3ce929d0e0e0001'

describe('child sampling in node telemetry', () => {
  const bodies: any[] = []
  const records: any[] = []
  let ingest: Server

  afterAll(() => {
    ingest.close()
  })

  it('weights sampled children and always exports outgoing http calls', async () => {
    const upstream = new Map<string, string>()
    ingest = createServer((req, res) => {
      const chunks: Buffer[] = []
      req.on('data', chunk => chunks.push(chunk))
      req.on('end', () => {
        if (req.url === '/v1/traces') bodies.push(JSON.parse(Buffer.concat(chunks).toString()))
        if (req.url === '/v1/logs') records.push(JSON.parse(Buffer.concat(chunks).toString()))
        if (req.url?.startsWith('/upstream/')) {
          upstream.set(req.url.slice('/upstream/'.length), String(req.headers.traceparent))
        }
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end('{}')
      })
    })
    const port = await new Promise<number>(resolve => {
      ingest.listen(0, '127.0.0.1', () => resolve((ingest.address() as { port: number }).port))
    })
    const t = startNodeTelemetry({
      service: 'hikari-api',
      version: '1',
      environment: 'test',
      endpoint: `http://127.0.0.1:${port}`,
      key: 'hkapm_node',
      childSampleRate: 0.1,
      runtimeIntervalMs: 20,
      resourceAttributes: { 'hikari.role': 'projection' },
    })
    const tracer = trace.getTracer('test')
    for (const traceId of [KEPT, DROPPED]) {
      const parent = trace.setSpanContext(ROOT_CONTEXT, {
        traceId,
        spanId: '00f067aa0ba902b7',
        traceFlags: TraceFlags.SAMPLED,
        isRemote: true,
      })
      const root = tracer.startSpan('GET /api/v3/galgames', { kind: SpanKind.SERVER }, parent)
      await context.with(trace.setSpan(ROOT_CONTEXT, root), () =>
        tracer.startActiveSpan(`resolve ${traceId}`, async resolve => {
          tracer.startSpan(`query ${traceId}`, { kind: SpanKind.CLIENT }).end()
          await (await fetch(`http://127.0.0.1:${port}/upstream/${traceId}`)).text()
          resolve.end()
        }),
      )
      root.end()
    }
    await new Promise(resolve => setTimeout(resolve, 80))
    await t.flush()
    await t.shutdown()

    const spans = bodies.flatMap(body =>
      body.resourceSpans.flatMap((rs: any) => rs.scopeSpans.flatMap((ss: any) => ss.spans)),
    )
    const attr = (span: any, key: string) =>
      span.attributes.find((kv: any) => kv.key === key)?.value
    expect(spans.filter((s: any) => s.kind === 2)).toHaveLength(2)
    const queries = spans.filter((s: any) => /^(query|resolve) /.test(s.name))
    expect(queries.map((s: any) => s.name).sort()).toEqual([`query ${KEPT}`, `resolve ${KEPT}`])
    for (const query of queries) {
      expect(attr(query, ATTR_SAMPLE_WEIGHT)).toEqual({ intValue: 10 })
      expect(attr(query, 'hikari.entry')).toEqual({ stringValue: 'http' })
    }
    const runtime = records
      .flatMap(body =>
        body.resourceLogs.flatMap((rl: any) =>
          rl.scopeLogs.flatMap((sl: any) =>
            sl.logRecords.map((record: any) => ({ record, resource: rl.resource })),
          ),
        ),
      )
      .filter(({ record }: any) => record.eventName === EVENT_RUNTIME)
    expect(runtime.length).toBeGreaterThan(0)
    const sample = runtime[0]!
    expect(attr(sample.resource, 'hikari.role')).toEqual({ stringValue: 'projection' })
    for (const key of [
      ATTR_LOOP_UTILIZATION,
      ATTR_LOOP_DELAY_P50,
      ATTR_LOOP_DELAY_P99,
      ATTR_LOOP_DELAY_MAX,
    ]) {
      expect(attr(sample.record, key)).toBeDefined()
    }
    for (const traceId of [KEPT, DROPPED]) {
      const call = spans.find(
        (s: any) =>
          s.kind === 3 && attr(s, 'url.full')?.stringValue?.endsWith(`/upstream/${traceId}`),
      )
      expect(call).toBeDefined()
      expect(call.traceId).toBe(traceId)
      expect(attr(call, 'http.request.method')).toEqual({ stringValue: 'GET' })
      expect(attr(call, 'hikari.entry')).toEqual({ stringValue: 'http' })
      expect(attr(call, ATTR_SAMPLE_WEIGHT)).toBeUndefined()
      expect(upstream.get(traceId)).toBe(`00-${traceId}-${call.spanId}-01`)
    }
  }, 20_000)
})

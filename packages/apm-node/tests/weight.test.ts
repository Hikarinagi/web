import { createServer, type Server } from 'node:http'

import { context, ROOT_CONTEXT, SpanKind, trace, TraceFlags } from '@opentelemetry/api'
import { afterAll, describe, expect, it } from 'vitest'

import { ATTR_SAMPLE_WEIGHT, startNodeTelemetry } from '../src/index'

const KEPT = '4bf92f3577b34da6a3ce929d0e0e000a'
const DROPPED = '4bf92f3577b34da6a3ce929d0e0e0001'

describe('child sampling in node telemetry', () => {
  const bodies: any[] = []
  let ingest: Server

  afterAll(() => {
    ingest.close()
  })

  it('weights sampled children and always exports outgoing http calls', async () => {
    ingest = createServer((req, res) => {
      const chunks: Buffer[] = []
      req.on('data', chunk => chunks.push(chunk))
      req.on('end', () => {
        if (req.url === '/v1/traces') bodies.push(JSON.parse(Buffer.concat(chunks).toString()))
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
      await context.with(trace.setSpan(ROOT_CONTEXT, root), async () => {
        tracer.startSpan(`query ${traceId}`, { kind: SpanKind.CLIENT }).end()
        await (await fetch(`http://127.0.0.1:${port}/upstream/${traceId}`)).text()
      })
      root.end()
    }
    await t.flush()
    await t.shutdown()

    const spans = bodies.flatMap(body =>
      body.resourceSpans.flatMap((rs: any) => rs.scopeSpans.flatMap((ss: any) => ss.spans)),
    )
    const attr = (span: any, key: string) =>
      span.attributes.find((kv: any) => kv.key === key)?.value
    expect(spans.filter((s: any) => s.kind === 2)).toHaveLength(2)
    const queries = spans.filter((s: any) => s.name.startsWith('query '))
    expect(queries.map((s: any) => s.name)).toEqual([`query ${KEPT}`])
    expect(attr(queries[0], ATTR_SAMPLE_WEIGHT)).toEqual({ intValue: 10 })
    expect(attr(queries[0], 'hikari.entry')).toEqual({ stringValue: 'http' })
    for (const traceId of [KEPT, DROPPED]) {
      const call = spans.find(
        (s: any) =>
          s.kind === 3 && attr(s, 'url.full')?.stringValue?.endsWith(`/upstream/${traceId}`),
      )
      expect(call).toBeDefined()
      expect(call.traceId).toBe(traceId)
      expect(attr(call, 'http.request.method')).toEqual({ stringValue: 'GET' })
      expect(attr(call, ATTR_SAMPLE_WEIGHT)).toBeUndefined()
    }
  }, 20_000)
})

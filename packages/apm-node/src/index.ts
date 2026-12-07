import { errorMonitor } from 'node:events'
import { IncomingMessage } from 'node:http'

import { resolveClientIp } from '@hikarinagi/shared'
import { context, propagation, trace, type Attributes, type Span } from '@opentelemetry/api'
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import type { Instrumentation } from '@opentelemetry/instrumentation'
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http'
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs'
import { NodeSDK } from '@opentelemetry/sdk-node'
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base'
import {
  ATTR_CLIENT_ADDRESS,
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions'
import type { Telemetry as BullTelemetry } from 'bullmq'

import { captureError, failSpan, log, track, type LogLevel } from './api'
import {
  ATTR_ORIGIN,
  ATTR_ORIGIN_NAME,
  ATTR_USER_ID,
  EntryLogProcessor,
  EntryProcessor,
  EntryPropagator,
  entrySampler,
  ORIGIN_EXTERNAL,
  SCOPE,
  type SampleRates,
} from './entry'
import { localRoot, ownerOf, writableSpan } from './root'
import { watchRuntime } from './runtime'
import { HeadSampler, RootContextManager, RootProcessor, sampleWeight } from './sample'

export {
  ATTR_CALLER,
  ATTR_CALLER_NAME,
  ATTR_ENTRY,
  ATTR_ENTRY_NAME,
  ATTR_ORIGIN,
  ATTR_ORIGIN_NAME,
  ATTR_USER_ID,
  ENTRIES,
  SCOPE,
  type Entry,
  type SampleRates,
} from './entry'
export { captureError, errorParts, failSpan, log, nameRoute, track, type LogLevel } from './api'
export { tick } from './schedule'
export {
  ATTR_LOOP_DELAY_MAX,
  ATTR_LOOP_DELAY_P50,
  ATTR_LOOP_DELAY_P99,
  ATTR_LOOP_UTILIZATION,
  EVENT_RUNTIME,
} from './runtime'
export {
  ATTR_CHILD_FAILURE,
  ATTR_CHILD_FAILURES,
  ATTR_PRISMA_DURATION,
  ATTR_PRISMA_OPERATIONS,
  ATTR_SAMPLE_FORCE,
  ATTR_SAMPLE_WEIGHT,
} from './sample'

export const ATTR_REQUEST_ID = 'hikari.request_id'
export const ATTR_OUTCOME = 'hikari.outcome'
export const ATTR_BIZ_CODE = 'hikari.biz_code'
export const ATTR_REQUEST_BIZ_CODE = 'hikari.request.biz_code'
export const ATTR_ROLE = 'hikari.role'

export interface NodeTelemetryOptions {
  service: string
  version: string
  environment: string
  endpoint: string
  key: string
  sampleRate?: number
  sampleRates?: SampleRates
  childSampleRate?: number
  runtimeIntervalMs?: number
  instrumentations?: Instrumentation[]
  resourceAttributes?: Attributes
  ignoreIncomingPaths?: string[]
  flushIntervalMs?: number
  requestIdHeader?: string
}

export interface NodeTelemetry {
  readonly enabled: boolean
  track(name: string, attributes?: Attributes): void
  captureError(error: unknown, attributes?: Attributes): void
  log(level: LogLevel, message: string, attributes?: Attributes): void
  failSpan(error: unknown, attributes?: Attributes): void
  flush(): Promise<void>
  shutdown(): Promise<void>
}

const disabled: NodeTelemetry = {
  enabled: false,
  track: () => undefined,
  captureError: () => undefined,
  log: () => undefined,
  failSpan: () => undefined,
  flush: () => Promise.resolve(),
  shutdown: () => Promise.resolve(),
}

let active: NodeTelemetry = disabled
const serverSpans = new WeakMap<IncomingMessage, Span>()
const abortedSpanIds = new Set<string>()

function markIfParentAborted(span: Span): void {
  const parent = (span as { parentSpanContext?: { spanId: string } }).parentSpanContext?.spanId
  const root = ownerOf(span)?.span.spanContext().spanId
  if ((parent && abortedSpanIds.has(parent)) || (root && abortedSpanIds.has(root))) {
    span.setAttribute(ATTR_OUTCOME, 'aborted')
  }
}

export function startNodeTelemetry(options: NodeTelemetryOptions): NodeTelemetry {
  const endpoint = options.endpoint.replace(/\/$/, '')
  const headers = { Authorization: `Bearer ${options.key}` }
  const ignored = options.ignoreIncomingPaths ?? ['/health']
  const ignoredPath = (url: string) => {
    const path = url.split('?')[0] ?? ''
    return ignored.some(prefix => path === prefix || path.startsWith(`${prefix}/`))
  }
  const delay = options.flushIntervalMs ?? 2000
  const weight = sampleWeight(options.childSampleRate)
  const spanProcessor = new BatchSpanProcessor(
    new OTLPTraceExporter({ url: `${endpoint}/v1/traces`, headers }),
    { scheduledDelayMillis: delay, maxQueueSize: 8192 },
  )
  const logProcessor = new BatchLogRecordProcessor({
    exporter: new OTLPLogExporter({ url: `${endpoint}/v1/logs`, headers }),
    scheduledDelayMillis: delay,
  })
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: options.service,
      [ATTR_SERVICE_VERSION]: options.version,
      'deployment.environment': options.environment,
      ...(options.resourceAttributes ?? {}),
    }),
    contextManager: new RootContextManager(),
    sampler: new HeadSampler(entrySampler(options.sampleRate ?? 1, options.sampleRates), weight),
    textMapPropagator: new EntryPropagator(options.service),
    spanProcessors: [new RootProcessor(weight), new EntryProcessor(), spanProcessor],
    logRecordProcessors: [new EntryLogProcessor(), logProcessor],
    instrumentations: [
      new HttpInstrumentation({
        ignoreIncomingRequestHook: request => ignoredPath(request.url ?? ''),
        requestHook: (span, request) => {
          if (!(request instanceof IncomingMessage)) {
            request.prependListener(errorMonitor, () => markIfParentAborted(span))
            return
          }
          serverSpans.set(request, span)
          const client = resolveClientIp({
            headers: request.headers,
            ip: request.socket.remoteAddress,
          })
          if (client) span.setAttribute(ATTR_CLIENT_ADDRESS, client)
          if (isDocumentRequest(request) && originOf(span) === ORIGIN_EXTERNAL) {
            span.setAttributes({
              [ATTR_ORIGIN]: 'browser',
              [ATTR_ORIGIN_NAME]: (request.url ?? '/').split('?')[0] ?? '/',
            })
          }
        },
        responseHook: (span, response) => {
          if (response instanceof IncomingMessage) {
            response.prependListener(errorMonitor, () => markIfParentAborted(span))
          }
          const requestId = responseHeader(response, options.requestIdHeader)
          if (requestId) span.setAttribute(ATTR_REQUEST_ID, requestId)
        },
      }),
      new UndiciInstrumentation({
        ignoreRequestHook: request =>
          `${request.origin}${request.path}`.startsWith(`${endpoint}/v1/`),
      }),
      ...(options.instrumentations ?? []),
    ],
  })
  sdk.start()
  const unwatch = watchRuntime(options.runtimeIntervalMs)
  const stop = () => {
    unwatch()
    void sdk.shutdown().catch(() => undefined)
  }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
  const telemetry: NodeTelemetry = {
    enabled: true,
    track,
    captureError,
    log,
    failSpan,
    flush: () =>
      Promise.all([spanProcessor.forceFlush(), logProcessor.forceFlush()]).then(() => undefined),
    shutdown: () => {
      unwatch()
      return sdk.shutdown()
    },
  }
  active = telemetry
  return telemetry
}

export function startNodeTelemetryFromEnv(
  service: string,
  version: string,
  extra: Partial<Omit<NodeTelemetryOptions, 'service' | 'version' | 'endpoint' | 'key'>> = {},
  env: NodeJS.ProcessEnv = process.env,
): NodeTelemetry {
  const endpoint = env.APM_ENDPOINT?.trim()
  const key = env.APM_INGEST_KEY?.trim()
  if (!endpoint || !key) return disabled
  const rate = Number(env.APM_SAMPLE_RATE ?? '1')
  return startNodeTelemetry({
    service,
    version,
    endpoint,
    key,
    environment: extra.environment ?? env.APM_ENVIRONMENT?.trim() ?? 'unknown',
    sampleRate: Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : 1,
    ...extra,
  })
}

export function telemetry(): NodeTelemetry {
  return active
}

export function identify(userId: string | number, request?: IncomingMessage): void {
  const id = String(userId)
  if (!id) return
  writableSpan()?.setAttribute(ATTR_USER_ID, id)
  if (request) serverSpans.get(request)?.setAttribute(ATTR_USER_ID, id)
}

export function currentTraceparent(): string | undefined {
  const carrier: Record<string, string> = {}
  propagation.inject(context.active(), carrier)
  return carrier.traceparent
}

export function setSpanAttributes(attributes: Attributes): void {
  const span = trace.getActiveSpan()
  if (span?.isRecording()) span.setAttributes(attributes)
  const root = localRoot()?.span
  if (!root || root === span) return
  const { [ATTR_BIZ_CODE]: code, ...rest } = attributes
  root.setAttributes(code === undefined ? rest : { ...rest, [ATTR_REQUEST_BIZ_CODE]: code })
}

export function currentSpan(): Span | undefined {
  return writableSpan()
}

export function markAborted(span: Span | undefined = writableSpan()): void {
  if (!span) return
  const root = ownerOf(span)?.span ?? localRoot()?.span
  for (const target of root && root !== span ? [span, root] : [span]) {
    target.setAttribute(ATTR_OUTCOME, 'aborted')
    const id = target.spanContext().spanId
    abortedSpanIds.add(id)
    setTimeout(() => abortedSpanIds.delete(id), 30_000).unref()
  }
}

export function spanOfRequest(request: IncomingMessage): Span | undefined {
  return serverSpans.get(request)
}

export function bullmqTelemetry(): BullTelemetry | undefined {
  if (!active.enabled) return undefined
  const { BullMQOtel } = require('bullmq-otel') as {
    BullMQOtel: new (options: { tracerName: string }) => BullTelemetry
  }
  return new BullMQOtel({ tracerName: SCOPE })
}

export function esmHookPath(): string {
  return require.resolve('@opentelemetry/instrumentation/hook.mjs')
}

function isDocumentRequest(request: IncomingMessage): boolean {
  const accept = request.headers.accept
  const value = Array.isArray(accept) ? accept.join(',') : (accept ?? '')
  return (request.method ?? 'GET') === 'GET' && value.includes('text/html')
}

function originOf(span: Span): string | undefined {
  const value = (span as { attributes?: Attributes }).attributes?.[ATTR_ORIGIN]
  return typeof value === 'string' ? value : undefined
}

function responseHeader(
  response: { getHeader?: (name: string) => unknown; headers?: Record<string, unknown> },
  name: string | undefined,
): string | undefined {
  if (!name) return undefined
  const raw = response.getHeader ? response.getHeader(name) : response.headers?.[name.toLowerCase()]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

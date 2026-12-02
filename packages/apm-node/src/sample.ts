import { createHash } from 'node:crypto'

import { SpanKind, SpanStatusCode, type Context } from '@opentelemetry/api'
import { hrTimeToMilliseconds } from '@opentelemetry/core'
import type { ReadableSpan, Span, SpanProcessor } from '@opentelemetry/sdk-trace-base'
import { ATTR_HTTP_REQUEST_METHOD } from '@opentelemetry/semantic-conventions'

export const ATTR_SAMPLE_WEIGHT = 'hikari.sample.weight'

export interface ChildSampleOptions {
  rate?: number
  keepSlowMs?: number
  maxPerRoot?: number
  maxBuffered?: number
  maxAgeMs?: number
  rememberMs?: number
  maxRemembered?: number
  maxOpen?: number
}

interface Pending {
  traceId: string
  since: number
  spans: ReadableSpan[]
}

export function inSample(traceId: string, weight: number): boolean {
  return createHash('sha256').update(traceId).digest().readUInt32BE(0) % weight === 0
}

export class ChildSampleProcessor implements SpanProcessor {
  private readonly weight: number
  private readonly keepSlowMs: number
  private readonly maxPerRoot: number
  private readonly maxBuffered: number
  private readonly maxAgeMs: number
  private readonly rememberMs: number
  private readonly maxRemembered: number
  private readonly maxOpen: number
  private readonly owners = new Map<string, string>()
  private readonly pending = new Map<string, Pending>()
  private readonly decided = new Map<string, { weight: number; at: number }>()
  private readonly timer: NodeJS.Timeout | undefined
  private buffered = 0

  constructor(
    private readonly inner: SpanProcessor,
    {
      rate = 1,
      keepSlowMs = 1000,
      maxPerRoot = 1024,
      maxBuffered = 8192,
      maxAgeMs = 60_000,
      rememberMs = 30_000,
      maxRemembered = 16_384,
      maxOpen = 65_536,
    }: ChildSampleOptions = {},
  ) {
    const weight = Math.round(1 / rate)
    this.weight = Number.isFinite(weight) && weight > 1 ? weight : 1
    this.keepSlowMs = keepSlowMs
    this.maxPerRoot = maxPerRoot
    this.maxBuffered = maxBuffered
    this.maxAgeMs = maxAgeMs
    this.rememberMs = rememberMs
    this.maxRemembered = maxRemembered
    this.maxOpen = maxOpen
    this.timer = this.weight > 1 ? setInterval(() => this.sweep(), 1000).unref() : undefined
  }

  onStart(span: Span, parentContext: Context): void {
    this.inner.onStart(span, parentContext)
    if (this.weight === 1) return
    const { traceId, spanId } = span.spanContext()
    const parent = span.parentSpanContext
    if (!parent || parent.isRemote) {
      this.owners.set(spanId, spanId)
      this.pending.set(spanId, { traceId, since: Date.now(), spans: [] })
    } else {
      const owner = this.owners.get(parent.spanId)
      if (owner === undefined) return
      this.owners.set(spanId, owner)
    }
    if (this.owners.size > this.maxOpen) this.owners.delete(this.owners.keys().next().value!)
  }

  onEnding(span: Span): void {
    this.inner.onEnding?.(span)
  }

  onEnd(span: ReadableSpan): void {
    if (this.weight === 1) {
      this.inner.onEnd(span)
      return
    }
    const { traceId, spanId } = span.spanContext()
    const owner = this.owners.get(spanId)
    this.owners.delete(spanId)
    const parent = span.parentSpanContext
    if (!parent || parent.isRemote) {
      this.inner.onEnd(span)
      this.settle(
        spanId,
        span.status.code === SpanStatusCode.ERROR ||
          hrTimeToMilliseconds(span.duration) >= this.keepSlowMs,
      )
      return
    }
    if (span.status.code === SpanStatusCode.ERROR) {
      if (owner !== undefined) this.settle(owner, true)
      this.inner.onEnd(span)
      return
    }
    if (
      span.kind === SpanKind.CLIENT
        ? span.attributes[ATTR_HTTP_REQUEST_METHOD] !== undefined
        : span.kind !== SpanKind.INTERNAL
    ) {
      this.inner.onEnd(span)
      return
    }
    if (owner !== undefined) {
      const entry = this.pending.get(owner)
      if (entry) {
        entry.spans.push(span)
        this.buffered += 1
        if (entry.spans.length >= this.maxPerRoot || this.buffered > this.maxBuffered) {
          this.settle(owner, false)
        }
        return
      }
      const decision = this.decided.get(owner)
      if (decision) {
        this.emit(span, decision.weight)
        return
      }
    }
    this.emit(span, inSample(traceId, this.weight) ? this.weight : 0)
  }

  forceFlush(): Promise<void> {
    for (const root of this.pending.keys()) this.settle(root, false)
    return this.inner.forceFlush()
  }

  shutdown(): Promise<void> {
    clearInterval(this.timer)
    for (const root of this.pending.keys()) this.settle(root, false)
    return this.inner.shutdown()
  }

  private settle(root: string, keepAll: boolean): void {
    const entry = this.pending.get(root)
    if (!entry) return
    this.pending.delete(root)
    this.buffered -= entry.spans.length
    const weight = keepAll ? 1 : inSample(entry.traceId, this.weight) ? this.weight : 0
    this.decided.set(root, { weight, at: Date.now() })
    if (this.decided.size > this.maxRemembered) {
      this.decided.delete(this.decided.keys().next().value!)
    }
    for (const span of entry.spans) this.emit(span, weight)
  }

  private emit(span: ReadableSpan, weight: number): void {
    if (weight === 0) return
    if (weight > 1) span.attributes[ATTR_SAMPLE_WEIGHT] = weight
    this.inner.onEnd(span)
  }

  private sweep(): void {
    const now = Date.now()
    for (const [root, entry] of this.pending) {
      if (now - entry.since < this.maxAgeMs) break
      this.settle(root, false)
    }
    for (const [root, decision] of this.decided) {
      if (now - decision.at < this.rememberMs) break
      this.decided.delete(root)
    }
  }
}

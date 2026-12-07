import { createHash } from 'node:crypto'

import {
  isSpanContextValid,
  SpanKind,
  trace,
  TraceFlags,
  type Attributes,
  type Context,
  type Link,
} from '@opentelemetry/api'
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks'
import {
  SamplingDecision,
  type Sampler,
  type SamplingResult,
  type Span,
  type SpanProcessor,
} from '@opentelemetry/sdk-trace-base'
import { ATTR_HTTP_REQUEST_METHOD } from '@opentelemetry/semantic-conventions'

import { ATTR_ENTRY } from './entry'
import { isCounting } from './prisma'
import { adopt, ownerOf, rootOf, ROOT_KEY } from './root'

export const ATTR_SAMPLE_WEIGHT = 'hikari.sample.weight'
export const ATTR_SAMPLE_FORCE = 'hikari.sample.force'
export const ATTR_PRISMA_OPERATIONS = 'hikari.prisma.operations'
export const ATTR_PRISMA_DURATION = 'hikari.prisma.duration_ms'
export const ATTR_CHILD_FAILURES = 'hikari.child_failures'
export const ATTR_CHILD_FAILURE = 'hikari.child_failure'

const RECORDED: SamplingResult = { decision: SamplingDecision.RECORD_AND_SAMPLED }
const SKIPPED: SamplingResult = { decision: SamplingDecision.NOT_RECORD }

export function inSample(traceId: string, weight: number): boolean {
  return createHash('sha256').update(traceId).digest().readUInt32BE(0) % weight === 0
}

export function sampleWeight(rate: number | undefined): number {
  const weight = Math.round(1 / (rate ?? 1))
  return Number.isFinite(weight) && weight > 1 ? weight : 1
}

export class HeadSampler implements Sampler {
  private readonly weighted: SamplingResult

  constructor(
    private readonly root: Sampler,
    weight: number,
  ) {
    this.weighted = { ...RECORDED, attributes: { [ATTR_SAMPLE_WEIGHT]: weight } }
  }

  shouldSample(
    ctx: Context,
    traceId: string,
    spanName: string,
    spanKind: SpanKind,
    attributes: Attributes,
    links: Link[],
  ): SamplingResult {
    const parent = trace.getSpanContext(ctx)
    if (!parent || !isSpanContextValid(parent)) {
      return this.root.shouldSample(ctx, traceId, spanName, spanKind, attributes, links)
    }
    const sampled = (parent.traceFlags & TraceFlags.SAMPLED) !== 0
    const owner = parent.isRemote ? undefined : rootOf(ctx)
    if (!owner) return sampled ? RECORDED : SKIPPED
    if (
      spanKind === SpanKind.CLIENT
        ? attributes[ATTR_HTTP_REQUEST_METHOD] !== undefined
        : spanKind !== SpanKind.INTERNAL
    ) {
      return RECORDED
    }
    if (owner.weight === 0) return SKIPPED
    return owner.weight > 1 ? this.weighted : RECORDED
  }

  toString(): string {
    return 'HeadSampler'
  }
}

export class RootProcessor implements SpanProcessor {
  constructor(private readonly weight: number) {}

  onStart(span: Span, parentContext: Context): void {
    const parent = span.parentSpanContext
    if (parent && !parent.isRemote) {
      const owner = rootOf(parentContext)
      if (owner) adopt(span, owner)
      return
    }
    const traceId = span.spanContext().traceId
    const forced = span.attributes[ATTR_SAMPLE_FORCE] === true || this.weight === 1
    adopt(span, {
      span,
      traceId,
      weight: forced ? 1 : inSample(traceId, this.weight) ? this.weight : 0,
      operations: 0,
      operationMs: 0,
      failures: 0,
    })
  }

  onEnding(span: Span): void {
    const owner = ownerOf(span)
    if (!owner || owner.span !== span) return
    const attributes: Attributes = {}
    const entry = span.attributes[ATTR_ENTRY]
    if (isCounting() && (owner.operations > 0 || (entry !== undefined && entry !== 'unknown'))) {
      attributes[ATTR_PRISMA_OPERATIONS] = owner.operations
      attributes[ATTR_PRISMA_DURATION] = Math.round(owner.operationMs * 1000) / 1000
    }
    if (owner.failures > 0) {
      attributes[ATTR_CHILD_FAILURES] = owner.failures
      if (owner.failure) attributes[ATTR_CHILD_FAILURE] = owner.failure
    }
    span.setAttributes(attributes)
  }

  onEnd(): void {}

  forceFlush(): Promise<void> {
    return Promise.resolve()
  }

  shutdown(): Promise<void> {
    return Promise.resolve()
  }
}

export class RootContextManager extends AsyncLocalStorageContextManager {
  override with<A extends unknown[], F extends (...args: A) => ReturnType<F>>(
    ctx: Context,
    fn: F,
    thisArg?: ThisParameterType<F>,
    ...args: A
  ): ReturnType<F> {
    const span = trace.getSpan(ctx)
    const owner = span && ownerOf(span)
    const next =
      owner && owner.span === span && ctx.getValue(ROOT_KEY) !== owner
        ? ctx.setValue(ROOT_KEY, owner)
        : ctx
    return super.with(next, fn, thisArg, ...args)
  }
}

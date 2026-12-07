import { context, createContextKey, trace, type Context, type Span } from '@opentelemetry/api'

export const ROOT_KEY = createContextKey('hikari.apm.local_root')

export interface LocalRoot {
  readonly span: Span
  readonly traceId: string
  readonly weight: number
  operations: number
  operationMs: number
  failures: number
  failure?: string
}

const owners = new WeakMap<Span, LocalRoot>()

export function ownerOf(span: Span): LocalRoot | undefined {
  return owners.get(span)
}

export function adopt(span: Span, root: LocalRoot): void {
  owners.set(span, root)
}

export function rootOf(ctx: Context): LocalRoot | undefined {
  const span = trace.getSpan(ctx)
  if (!span) return undefined
  return owners.get(span) ?? localRoot(ctx)
}

export function localRoot(ctx: Context = context.active()): LocalRoot | undefined {
  const root = ctx.getValue(ROOT_KEY) as LocalRoot | undefined
  return root && root.traceId === trace.getSpanContext(ctx)?.traceId ? root : undefined
}

export function writableSpan(ctx: Context = context.active()): Span | undefined {
  const span = trace.getSpan(ctx)
  if (!span || span.isRecording() || span.spanContext().isRemote) return span
  return localRoot(ctx)?.span ?? span
}

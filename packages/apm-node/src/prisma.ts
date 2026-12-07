import { performance } from 'node:perf_hooks'

import { context, trace, type Context } from '@opentelemetry/api'

import { rootOf } from './root'
import { isThenable } from './schedule'

type Callback = (...args: unknown[]) => unknown

export interface TracingHelper {
  runInChildSpan(options: string | { name: string; context?: Context }, callback: Callback): unknown
}

const COUNTED = Symbol.for('hikari.apm.prisma_counted')

let counting = false

export function isCounting(): boolean {
  return counting
}

export function countOperations(helper: TracingHelper): TracingHelper {
  const counted = Object.create(helper) as TracingHelper & { [COUNTED]: true }
  counted[COUNTED] = true
  counted.runInChildSpan = (options, callback) => {
    const ctx = (typeof options === 'string' ? undefined : options.context) ?? context.active()
    const owner = rootOf(ctx)
    const skip = owner ? owner.weight === 0 : trace.getSpan(ctx)?.isRecording() === false
    const run = () => (skip ? callback() : helper.runInChildSpan(options, callback))
    if (!owner || (typeof options === 'string' ? options : options.name) !== 'operation') {
      return run()
    }
    const start = performance.now()
    const settle = () => {
      owner.operations += 1
      owner.operationMs += performance.now() - start
    }
    const result = run()
    if (!isThenable(result)) {
      settle()
      return result
    }
    return result.then(
      value => {
        settle()
        return value
      },
      (error: unknown) => {
        settle()
        throw error
      },
    )
  }
  return counted
}

export function countPrisma(scope = globalThis as unknown as Record<string, unknown>): void {
  const holders = new Set<{ helper?: TracingHelper }>()
  for (const key of Object.keys(scope)) {
    const holder = scope[key] as { helper?: TracingHelper } | undefined
    if (key.endsWith('PRISMA_INSTRUMENTATION') && holder?.helper) holders.add(holder)
  }
  for (const holder of holders) {
    if (holder.helper && !(COUNTED in holder.helper)) holder.helper = countOperations(holder.helper)
  }
  counting = counting || holders.size > 0
}

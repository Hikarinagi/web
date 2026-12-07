import { monitorEventLoopDelay, performance, type EventLoopUtilization } from 'node:perf_hooks'

import { logs, SeverityNumber } from '@opentelemetry/api-logs'

import { SCOPE } from './api'

export const EVENT_RUNTIME = 'runtime'
export const ATTR_LOOP_UTILIZATION = 'nodejs.eventloop.utilization'
export const ATTR_LOOP_DELAY_P50 = 'nodejs.eventloop.delay.p50'
export const ATTR_LOOP_DELAY_P99 = 'nodejs.eventloop.delay.p99'
export const ATTR_LOOP_DELAY_MAX = 'nodejs.eventloop.delay.max'

export function watchRuntime(intervalMs = 15_000): () => void {
  const delay = monitorEventLoopDelay({ resolution: 10 })
  delay.enable()
  let last: EventLoopUtilization = performance.eventLoopUtilization()
  const timer = setInterval(() => {
    const now = performance.eventLoopUtilization()
    const { utilization } = performance.eventLoopUtilization(now, last)
    last = now
    const seconds = (value: number) => (Number.isFinite(value) ? value / 1e9 : 0)
    logs.getLogger(SCOPE).emit({
      eventName: EVENT_RUNTIME,
      body: EVENT_RUNTIME,
      severityNumber: SeverityNumber.INFO,
      attributes: {
        [ATTR_LOOP_UTILIZATION]: Math.round(utilization * 10_000) / 10_000,
        [ATTR_LOOP_DELAY_P50]: seconds(delay.percentile(50)),
        [ATTR_LOOP_DELAY_P99]: seconds(delay.percentile(99)),
        [ATTR_LOOP_DELAY_MAX]: seconds(delay.max),
      },
    })
    delay.reset()
  }, intervalMs)
  timer.unref()
  return () => {
    clearInterval(timer)
    delay.disable()
  }
}

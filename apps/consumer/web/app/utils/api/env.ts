import { HIKARI_ENV_HEADER } from '#shared/utils/hikari-env'

let value: string | undefined
let started = false

export function attachEnv({ options }: { options: { headers: Headers } }) {
  if (import.meta.server) return
  if (value) {
    options.headers.set(HIKARI_ENV_HEADER, value)
    return
  }
  if (started) return
  started = true
  requestIdleCallback(
    () => {
      void import('./fingerprint')
        .then(({ fingerprint }) => fingerprint())
        .then(
          result => {
            value = result
          },
          () => undefined,
        )
    },
    { timeout: 2000 },
  )
}

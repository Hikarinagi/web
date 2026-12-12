import {
  HIKARI_BIZ_CODE,
  HIKARI_CHALLENGE_CAPABLE_HEADER,
  HIKARI_CHALLENGE_HEADER,
} from '@hikarinagi/shared'
import { toast } from '@hina-ui/vue'
import { translate } from '~/utils/i18n'
import { normalizeApiError } from './error'

let flight: Promise<boolean> | null = null

export async function withChallenge<T>(
  method: string,
  send: (headers?: Record<string, string>) => Promise<T>,
): Promise<T> {
  if (import.meta.server || method === 'GET' || method === 'HEAD') return send()
  const capable = { [HIKARI_CHALLENGE_CAPABLE_HEADER]: '1' }
  try {
    return await send(capable)
  } catch (error) {
    const challenge = normalizeApiError(error)
    const endpoint =
      challenge.code === HIKARI_BIZ_CODE.RISK_CHALLENGE_REQUIRED
        ? challenge.challenge?.endpoint
        : undefined
    if (!endpoint) throw error
    if (flight) {
      if (await flight) return send(capable)
      throw error
    }

    const attempt = solve(endpoint).then(
      token => send({ ...capable, [HIKARI_CHALLENGE_HEADER]: token }),
      () => Promise.reject(error),
    )
    const current = attempt.then(
      () => true,
      (reason: unknown) => {
        const { code } = normalizeApiError(reason)
        return (
          reason !== error &&
          code !== HIKARI_BIZ_CODE.RISK_CHALLENGE_REQUIRED &&
          code !== HIKARI_BIZ_CODE.RISK_DENIED
        )
      },
    )
    flight = current
    void current.then(() => {
      if (flight === current) flight = null
    })
    return attempt
  }
}

async function solve(endpoint: string): Promise<string> {
  const notice = toast.loading(translate('error.verifying'))
  try {
    const { solveCap } = await import('./cap')
    return await solveCap(endpoint)
  } finally {
    toast.dismiss(notice)
  }
}

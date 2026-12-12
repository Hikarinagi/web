import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { getCookie, type H3Event } from 'h3'

export function createDevice(secret: string): string {
  const id = randomBytes(16).toString('base64url')
  return `${id}${createHmac('sha256', secret).update(id).digest('base64url')}`
}

export function readDevice(
  event: H3Event,
  risk: { deviceSecret: string; deviceCookie: string } | undefined,
): string | null {
  const value = risk?.deviceSecret ? getCookie(event, risk.deviceCookie) : undefined
  if (!risk || !value || !/^[\w-]{65}$/.test(value)) return null
  const expected = createHmac('sha256', risk.deviceSecret)
    .update(value.slice(0, 22))
    .digest('base64url')
  return timingSafeEqual(Buffer.from(value.slice(22)), Buffer.from(expected)) ? value : null
}

import { COOKIE_HEADER } from '@hikarinagi/shared'
import { defineEventHandler, getRequestHeader, setCookie } from 'h3'
import { serverRuntimeConfig } from '../utils/backend-request'
import { createDevice, readDevice } from '../utils/device'

export default defineEventHandler(event => {
  const { risk } = serverRuntimeConfig(event)
  const path = event.path.split('?')[0] ?? ''
  if (
    !risk?.deviceSecret ||
    /^\/(?:api|_nuxt|_fonts|_cap|health)(?:\/|$)/.test(path) ||
    /\.\w+$/.test(path) ||
    readDevice(event, risk)
  ) {
    return
  }

  const device = createDevice(risk.deviceSecret)
  setCookie(event, risk.deviceCookie, device, {
    domain: risk.deviceCookieDomain || undefined,
    httpOnly: true,
    maxAge: 400 * 24 * 60 * 60,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  const cookies = (getRequestHeader(event, COOKIE_HEADER) ?? '')
    .split(';')
    .map(pair => pair.trim())
    .filter(pair => pair && !pair.startsWith(`${risk.deviceCookie}=`))
  event.node.req.headers[COOKIE_HEADER] = [...cookies, `${risk.deviceCookie}=${device}`].join('; ')
})

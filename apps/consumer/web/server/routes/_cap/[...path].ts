import { AUTHORIZATION_HEADER, COOKIE_HEADER } from '@hikarinagi/shared'
import {
  defineEventHandler,
  getProxyRequestHeaders,
  getRequestURL,
  getRouterParam,
  readRawBody,
  sendProxy,
} from 'h3'
import { serverRuntimeConfig } from '../../utils/backend-request'

export default defineEventHandler(async event => {
  const { risk } = serverRuntimeConfig(event)
  const [siteKey, route, ...rest] = (getRouterParam(event, 'path') ?? '').split('/')
  if (
    !risk?.capUrl ||
    !risk.capSiteKey ||
    siteKey !== risk.capSiteKey ||
    rest.length > 0 ||
    (route !== 'challenge' && route !== 'redeem')
  ) {
    return new Response(null, { status: 404 })
  }

  const headers = new Headers(getProxyRequestHeaders(event) as Record<string, string>)
  headers.delete(COOKIE_HEADER)
  headers.delete(AUTHORIZATION_HEADER)
  const body = ['DELETE', 'PATCH', 'POST', 'PUT'].includes(event.method)
    ? await readRawBody(event, false)
    : undefined

  return sendProxy(
    event,
    `${risk.capUrl.replace(/\/+$/, '')}/${siteKey}/${route}${getRequestURL(event).search}`,
    { fetchOptions: { method: event.method, headers, body: body && new Uint8Array(body) } },
  )
})

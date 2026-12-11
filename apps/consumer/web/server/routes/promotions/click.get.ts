import { defineEventHandler, getQuery, sendRedirect } from 'h3'
import { PROMO_PREVIEW_PATTERN } from '#shared/utils/promo-preview'
import { fetchBackendData } from '../../utils/backend-api'

export default defineEventHandler(async event => {
  const { token, creative } = getQuery(event)
  const id = Number(creative)
  if (typeof token !== 'string' || !PROMO_PREVIEW_PATTERN.test(token) || !Number.isInteger(id)) {
    return sendRedirect(event, '/', 302)
  }
  const click = await fetchBackendData(event, '/api/v3/promotions/click', {
    query: { token, creative: id },
  }).catch(() => null)
  return sendRedirect(event, click?.link ?? '/', 302)
})

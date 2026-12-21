import { defineEventHandler, getRequestURL, sendRedirect } from 'h3'

export default defineEventHandler(event => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return
  const url = getRequestURL(event)
  const path = url.pathname
  if (path.length < 2 || !path.endsWith('/')) return
  if (/^\/(?:api|_nuxt|_fonts|_cap|_i18n|__sitemap__|nagi)(?:\/|$)/.test(path)) return
  return sendRedirect(event, `${path.replace(/\/+$/, '') || '/'}${url.search}`, 301)
})

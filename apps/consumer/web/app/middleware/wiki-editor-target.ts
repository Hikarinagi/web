import type { EditorTargetPageData } from '~~/server/api/pages/entries/[id]/target.get'

export default defineNuxtRouteMiddleware(async (to, from) => {
  const id = String(to.params.id)
  if (from.fullPath !== to.fullPath && from.name === to.name && String(from.params.id) === id)
    return
  const nuxtApp = useNuxtApp()
  if (import.meta.client && nuxtApp.isHydrating && nuxtApp.payload.serverRendered) return
  if (import.meta.client && useCreatorTabsStore().find(to.fullPath)) return
  const seq = useNavigationSeq()
  const ticket = seq.value
  const request = useRequestFetch()
  const found = await request<EditorTargetPageData>(`/api/pages/entries/${id}/target`).catch(
    () => null,
  )
  if (seq.value !== ticket) return abortNavigation()
  if (!found?.target) return
  const target = new URL(found.target, 'http://editor.local')
  return navigateTo({
    path: target.pathname,
    query: { ...to.query, ...Object.fromEntries(target.searchParams) },
    hash: to.hash,
  })
})

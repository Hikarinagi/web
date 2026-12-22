export default defineNuxtRouteMiddleware(to => {
  const auth = useAuthStore()
  if (!auth.banned || to.path === '/setting/enforcement') return

  return navigateTo('/setting/enforcement', { replace: true })
})

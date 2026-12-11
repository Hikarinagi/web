export default defineNuxtRouteMiddleware(to => {
  const theme = to.query.promo_theme
  if (theme === 'dark' || theme === 'light') to.meta.colorMode = theme
})

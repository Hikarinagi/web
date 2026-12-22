import { useAuthSession } from '~/features/auth/composables/useAuthSession'

export default defineNuxtPlugin({
  name: 'auth-init-client',
  dependsOn: ['hikari-fetch'],
  setup() {
    const auth = useAuthStore()
    const router = useRouter()
    const { ensureLoaded } = useAuthSession()

    onNuxtReady(async () => {
      if (auth.loaded) return
      await ensureLoaded()
      if (auth.banned) await router.replace('/setting/enforcement')
    })
  },
})

import { defineStore } from 'pinia'

import type { CurrentUser } from '~/types/auth'
import { emitAuthChange } from '~/utils/auth-cleanup'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<CurrentUser | null>(null)
  const loading = ref(false)
  const loaded = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  const banned = computed(() => user.value?.status === 'BANNED')

  function setUser(nextUser: CurrentUser | null) {
    const prevId = user.value?.id ?? null
    const nextId = nextUser?.id ?? null
    user.value = nextUser
    loaded.value = true
    if (prevId !== nextId) emitAuthChange()
  }

  if (import.meta.client) {
    watch(
      () => user.value?.id ?? null,
      id => useApm().identify(id === null ? null : String(id)),
      { immediate: true },
    )
  }

  function setLoading(nextLoading: boolean) {
    loading.value = nextLoading
  }

  return {
    banned,
    isAuthenticated,
    loaded,
    loading,
    setLoading,
    setUser,
    user,
  }
})

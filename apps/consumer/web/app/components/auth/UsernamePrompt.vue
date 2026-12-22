<script setup lang="ts">
  import { isAutoUsername } from '~/utils/user'

  defineOptions({ name: 'AuthUsernamePrompt' })

  const auth = useAuthStore()
  const { t } = useLocaleText()
  const dismissed = useLocalStorage('hikari-username-prompt-dismissed', false)
  const open = ref(false)

  const needsSetup = computed(() => {
    const u = auth.user
    return !!u && !auth.banned && !u.username_changed && isAutoUsername(u.name)
  })

  function maybeShow() {
    if (auth.loaded && needsSetup.value && !dismissed.value) open.value = true
  }

  onMounted(maybeShow)
  watch(() => [auth.loaded, auth.user?.id], maybeShow)
  watch(open, visible => {
    if (!visible) dismissed.value = true
  })
</script>

<template>
  <UserChangeUsernameDialog
    v-if="auth.user"
    v-model:visible="open"
    :current="auth.user.name"
    :dismissable-mask="false"
    :intro="t('auth.usernameIntro')"
  />
</template>

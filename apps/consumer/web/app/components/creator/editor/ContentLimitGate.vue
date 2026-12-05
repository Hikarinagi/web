<script setup lang="ts">
  import { Alert, Button, Inline, Panel, Stack } from '@hina-ui/vue'
  import { ArrowLeft, Check, ShieldAlert } from '@lucide/vue'

  const props = defineProps<{
    redirectTo: string
  }>()

  const { t } = useLocaleText()
  const auth = useAuthStore()
  const submitting = ref(false)
  const nav = usePageNav()

  const canEnter = computed(
    () => !!auth.user && auth.user.sexual_2_limit !== 'NEVER_SHOW_NSFW_CONTENT',
  )

  watch(
    () => canEnter.value && nav.current(),
    go => {
      if (go) void nav.replace(props.redirectTo)
    },
    { immediate: true },
  )

  async function enableAndContinue() {
    if (submitting.value || !auth.user) return

    submitting.value = true

    try {
      await hikariRequest<'/api/v3/user/me/settings', 'patch'>('/api/v3/user/me/settings', {
        method: 'PATCH',
        body: {
          sexual_1_limit:
            auth.user.sexual_1_limit === 'NEVER_SHOW_NSFW_CONTENT'
              ? 'SHOW_WITH_SPOILER'
              : auth.user.sexual_1_limit,
          sexual_2_limit: 'SHOW_WITH_SPOILER',
        },
      })
      const user = await hikariRequest('/api/v3/user/me', { toast: false })
      auth.setUser(user)
    } finally {
      submitting.value = false
    }
  }

  function back() {
    void nav.back('/create/wiki')
  }
</script>

<template>
  <Panel
    :title="t('creator.contentLimit.title')"
    :description="t('creator.contentLimit.description')"
    class="mx-auto w-full max-w-2xl"
  >
    <template #icon><ShieldAlert /></template>
    <Stack gap="md">
      <Alert tone="warning">
        {{ t('creator.contentLimit.alert') }}
      </Alert>

      <Inline gap="sm">
        <Button :loading="submitting" @click="enableAndContinue">
          <template #icon><Check /></template>
          {{ t('creator.contentLimit.confirm') }}
        </Button>
        <Button variant="outline" tone="neutral" @click="back">
          <template #icon><ArrowLeft /></template>
          {{ t('common.back') }}
        </Button>
      </Inline>
    </Stack>
  </Panel>
</template>

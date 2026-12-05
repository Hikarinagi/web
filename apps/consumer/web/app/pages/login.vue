<script setup lang="ts">
  import { Button, Stack } from '@hina-ui/vue'
  import { NuxtLink } from '#components'

  const route = useRoute()
  const { toLogin } = useAuthGate()
  const { t } = useLocaleText()
  const authError = typeof route.query.auth_error === 'string'
  const adminOnly = route.query.auth_error === 'admin_only'
  const redirectTo =
    typeof route.query.redirect_to === 'string' && route.query.redirect_to.startsWith('/')
      ? route.query.redirect_to
      : '/'

  onMounted(() => {
    if (!authError) toLogin('login', redirectTo)
  })
</script>

<template>
  <AuthPageCard
    v-if="adminOnly"
    :subtitle="t('login.adminOnly.subtitle')"
    :title="t('login.adminOnly.title')"
  >
    <Stack gap="sm">
      <Button block @click="toLogin('login', redirectTo)">{{ t('login.adminOnly.switch') }}</Button>
      <Button :as="NuxtLink" to="/" block variant="outline" tone="neutral">
        {{ t('common.home') }}
      </Button>
    </Stack>
  </AuthPageCard>
  <AuthPageCard
    v-else-if="authError"
    :subtitle="t('login.failed.subtitle')"
    :title="t('login.failed.title')"
  >
    <Button block @click="toLogin('login', redirectTo)">{{ t('login.failed.retry') }}</Button>
  </AuthPageCard>
  <AuthRedirecting v-else :text="t('login.redirecting')" />
</template>

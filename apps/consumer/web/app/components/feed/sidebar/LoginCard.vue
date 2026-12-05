<script setup lang="ts">
  import { Card, Heading, Inline, Stack } from '@hina-ui/vue'

  const { toLogin } = useAuthGate()
  const { t } = useLocaleText()
</script>

<template>
  <Card as="section">
    <Stack gap="md">
      <Heading :level="2" size="base">{{ t('feed.sidebar.loginTitle') }}</Heading>
      <Inline gap="sm">
        <Button class="flex-1" @click="toLogin('login')">{{ t('common.login') }}</Button>
        <Button variant="outline" tone="neutral" @click="toLogin('register')">{{
          t('common.register')
        }}</Button>
      </Inline>
    </Stack>
  </Card>
</template>

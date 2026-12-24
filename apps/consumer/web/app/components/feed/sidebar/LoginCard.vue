<script setup lang="ts">
  import { Card, Heading, Inline, Stack, Text } from '@hina-ui/vue'

  const { toLogin } = useAuthGate()
  const { t } = useLocaleText()
</script>

<template>
  <Card as="section">
    <Stack gap="md">
      <Stack gap="xs">
        <Heading :level="2" size="base">{{ t('feed.sidebar.loginTitle') }}</Heading>
        <Text size="sm" tone="muted">{{ t('feed.sidebar.loginCheckin') }}</Text>
      </Stack>
      <Inline gap="sm">
        <Button class="flex-1" @click="toLogin('login')">{{ t('common.login') }}</Button>
        <Button variant="outline" tone="neutral" @click="toLogin('register')">{{
          t('common.register')
        }}</Button>
      </Inline>
    </Stack>
  </Card>
</template>

<script setup lang="ts">
  import { Button, Dialog, Image, Stack, Text } from '@hina-ui/vue'
  import type { AuthMode } from '~/types/auth'

  defineOptions({ name: 'AuthLoginPrompt' })

  const { toLogin, promptOpen } = useAuthGate()
  const { t } = useLocaleText()

  function go(mode: AuthMode) {
    promptOpen.value = false
    toLogin(mode)
  }
</script>

<template>
  <Dialog v-model:open="promptOpen" :title="t('auth.prompt.title')" size="md">
    <template #body>
      <Stack gap="lg" align="center" class="p-8 text-center">
        <Image
          src="/brand/hikarinagi-icon.webp"
          alt=""
          eager
          :lazy="false"
          :skeleton="false"
          :draggable="false"
          :ratio="1"
          fit="contain"
          class="size-16 rounded-2xl"
        />
        <Stack gap="xs">
          <Text size="xl" weight="semibold">
            <LocaleMessage keypath="auth.prompt.welcome">
              <template #brand><BrandMark inline /></template>
            </LocaleMessage>
          </Text>
          <Text tone="muted">{{ t('auth.prompt.subtitle') }}</Text>
        </Stack>
        <Stack gap="sm" class="w-full">
          <Button size="lg" @click="go('login')">{{ t('common.login') }}</Button>
          <Button size="lg" variant="outline" tone="neutral" @click="go('register')">
            {{ t('auth.prompt.register') }}
          </Button>
        </Stack>
      </Stack>
    </template>
  </Dialog>
</template>

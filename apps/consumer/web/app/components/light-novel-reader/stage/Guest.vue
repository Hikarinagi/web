<script setup lang="ts">
  import { Button, Center, Empty } from '@hina-ui/vue'
  import { LogIn } from '@lucide/vue'

  defineOptions({ name: 'LightNovelReaderStageGuest' })

  const { toLogin } = useAuthGate()
  const { t } = useLocaleText()
</script>

<template>
  <Center class="absolute inset-0 bg-canvas p-4">
    <Empty
      :title="t('lightNovelReader.stage.guest.title')"
      :description="t('lightNovelReader.stage.guest.description')"
      class="max-w-sm"
    >
      <template #icon><LogIn aria-hidden="true" /></template>
      <template #actions>
        <Button size="sm" @click="toLogin('login')">
          {{ t('common.login') }}
        </Button>
        <Button size="sm" variant="ghost" tone="neutral" @click="toLogin('register')">
          {{ t('common.register') }}
        </Button>
      </template>
    </Empty>
  </Center>
</template>

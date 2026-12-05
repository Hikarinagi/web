<script setup lang="ts">
  import { Alert, Button, CodeBlock, Dialog, Stack } from '@hina-ui/vue'

  defineOptions({ name: 'DeveloperConsoleSecretDialog' })

  const visible = defineModel<boolean>('visible', { required: true })
  const props = defineProps<{ secret: { client_id: string; client_secret: string } | null }>()

  const { t } = useLocaleText()
  const code = computed(() => (props.secret ? props.secret.client_secret : ''))
</script>

<template>
  <Dialog v-model:open="visible" :title="t('developer.console.secret.title')" size="lg" locked>
    <template #content>
      <Stack gap="md">
        <Alert tone="warning">{{ t('developer.console.secret.warning') }}</Alert>
        <CodeBlock :code="code" />
      </Stack>
    </template>

    <template #footer>
      <Button @click="visible = false">{{ t('developer.console.secret.saved') }}</Button>
    </template>
  </Dialog>
</template>

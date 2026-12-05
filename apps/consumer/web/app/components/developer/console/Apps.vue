<script setup lang="ts">
  import { Button, Empty, Panel, Stack } from '@hina-ui/vue'
  import { Boxes, Plus } from '@lucide/vue'
  import type { DevelopersConsolePageData } from '~~/server/api/pages/developers/console.get'

  defineOptions({ name: 'DeveloperConsoleApps' })

  const props = defineProps<{
    apps: DevelopersConsolePageData['apps']
    limit: DevelopersConsolePageData['limit']
  }>()
  const emit = defineEmits<{ changed: [] }>()

  const { t } = useLocaleText()
  const atLimit = computed(() => props.apps.length >= props.limit)
  const limitHint = computed(() => {
    if (!atLimit.value) return undefined
    if (props.limit === 0) return t('developer.console.closed')
    return t('developer.console.atLimit', { limit: props.limit })
  })

  const createOpen = ref(false)
  const secret = ref<{ client_id: string; client_secret: string } | null>(null)
  const secretOpen = ref(false)

  function onCreated(created: { client_id: string; client_secret: string | null }) {
    createOpen.value = false
    if (created.client_secret) {
      secret.value = { client_id: created.client_id, client_secret: created.client_secret }
      secretOpen.value = true
    }
    emit('changed')
  }
</script>

<template>
  <Stack gap="lg">
    <Panel :title="t('developer.console.apps')" :count="props.apps.length" :description="limitHint">
      <template #actions>
        <Button :disabled="atLimit" @click="createOpen = true">
          <template #icon><Plus /></template>
          {{ t('developer.console.create') }}
        </Button>
      </template>

      <Empty v-if="!props.apps.length" :title="t('developer.console.empty')">
        <template #icon><Boxes /></template>
      </Empty>
      <Stack v-else gap="none" class="divide-y divide-line">
        <DeveloperConsoleAppItem v-for="app in props.apps" :key="app.client_id" :app />
      </Stack>
    </Panel>

    <DeveloperConsoleCreateDialog v-model:visible="createOpen" @created="onCreated" />
    <DeveloperConsoleSecretDialog v-model:visible="secretOpen" :secret />
  </Stack>
</template>

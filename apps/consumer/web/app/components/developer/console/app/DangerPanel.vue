<script setup lang="ts">
  import { Button, Inline, Panel, Stack, Text, toast } from '@hina-ui/vue'
  import type { DeveloperAppPageData } from '~~/server/api/pages/developers/console/apps/[clientId].get'
  import { AlertTriangle } from '@lucide/vue'

  defineOptions({ name: 'DeveloperConsoleAppDangerPanel' })

  const props = defineProps<{ app: DeveloperAppPageData['app'] }>()
  const emit = defineEmits<{ changed: [] }>()

  const { confirm } = useHikariConfirm()
  const { t } = useLocaleText()
  const busy = ref(false)

  async function toggleEnabled() {
    busy.value = true
    try {
      await hikariRequest<'/api/v3/user/me/developer/apps/{client_id}', 'patch'>(
        '/api/v3/user/me/developer/apps/{client_id}',
        {
          method: 'patch',
          path: { client_id: props.app.client_id },
          body: { enabled: !props.app.enabled },
        },
      )
      toast.success(
        t(
          props.app.enabled
            ? 'developer.app.danger.disabledToast'
            : 'developer.app.danger.enabledToast',
        ),
      )
      emit('changed')
    } finally {
      busy.value = false
    }
  }

  function confirmRemove() {
    confirm({
      title: t('developer.app.danger.remove'),
      description: t('developer.app.danger.removeDescription', { name: props.app.client_name }),
      confirmText: t('common.delete'),
      tone: 'danger',
      onConfirm: () => remove(),
    })
  }

  async function remove() {
    busy.value = true
    try {
      await hikariRequest<'/api/v3/user/me/developer/apps/{client_id}', 'delete'>(
        '/api/v3/user/me/developer/apps/{client_id}',
        { method: 'delete', path: { client_id: props.app.client_id } },
      )
      toast.success(t('developer.app.danger.removed'))
      await navigateTo('/developers/console')
    } finally {
      busy.value = false
    }
  }
</script>

<template>
  <Panel :title="t('developer.app.danger.title')">
    <template #icon><AlertTriangle /></template>
    <Stack gap="none" class="divide-y divide-line">
      <Inline gap="md" align="center" justify="between" class="py-3">
        <Text as="span" size="sm" weight="medium">
          {{ t(app.enabled ? 'developer.app.danger.disable' : 'developer.app.danger.enable') }}
        </Text>
        <Button variant="outline" tone="neutral" :loading="busy" @click="toggleEnabled">
          {{
            t(
              app.enabled
                ? 'developer.app.danger.disableAction'
                : 'developer.app.danger.enableAction',
            )
          }}
        </Button>
      </Inline>
      <Inline gap="md" align="center" justify="between" class="py-3">
        <Text as="span" size="sm" weight="medium">{{ t('developer.app.danger.remove') }}</Text>
        <Button tone="danger" :loading="busy" @click="confirmRemove">
          {{ t('common.delete') }}
        </Button>
      </Inline>
    </Stack>
  </Panel>
</template>

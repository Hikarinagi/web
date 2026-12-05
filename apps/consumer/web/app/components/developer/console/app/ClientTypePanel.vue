<script setup lang="ts">
  import { FormField, Heading, RadioGroup, Section, Select, Stack, Text } from '@hina-ui/vue'
  import type { SelectOption } from '@hina-ui/vue'
  import type { DeveloperAppPageData } from '~~/server/api/pages/developers/console/apps/[clientId].get'
  import {
    appFormOf,
    appFormValue,
    DEVELOPER_APP_FORMS,
    DEVELOPER_AUTH_METHODS,
  } from '~/features/developer/appForms'

  defineOptions({ name: 'DeveloperConsoleAppClientTypePanel' })

  const props = defineProps<{ app: DeveloperAppPageData['app'] }>()
  const emit = defineEmits<{
    changed: []
    rotated: [secret: { client_id: string; client_secret: string }]
  }>()

  const { confirm } = useHikariConfirm()
  const { t } = useLocaleText()
  const busy = ref(false)
  const current = computed(() => appFormValue(props.app.client_type, props.app.application_type))
  const confidential = computed(() => props.app.client_type === 'confidential')

  const formOptions = DEVELOPER_APP_FORMS.map(option => ({
    value: option.value,
    label: t(option.label),
    description: t(option.hint),
  }))

  const authMethodOptions = computed<SelectOption<{ hint: string }>[]>(() =>
    DEVELOPER_AUTH_METHODS.map(method => ({
      value: method.value,
      label: method.label,
      hint: t(method.hint),
    })),
  )

  function confirmSwitch(next: string | number | null | undefined) {
    const value = String(next ?? '')
    if (busy.value || !value || value === current.value) return
    const shape = appFormOf(value)
    const losesSecret = confidential.value && shape.client_type === 'public'
    const gainsSecret = !confidential.value && shape.client_type === 'confidential'

    confirm({
      title: t('developer.app.clientType.switchTo', { label: t(shape.label) }),
      description: [
        losesSecret ? t('developer.app.clientType.losesSecret') : '',
        gainsSecret ? t('developer.app.clientType.gainsSecret') : '',
        t('developer.app.clientType.redirectRule', { redirect: t(shape.redirect) }),
      ]
        .filter(Boolean)
        .join('\n'),
      confirmText: t('developer.app.clientType.switch'),
      tone: losesSecret ? 'danger' : 'accent',
      onConfirm: () =>
        save({ client_type: shape.client_type, application_type: shape.application_type }),
    })
  }

  async function save(body: Record<string, string>) {
    busy.value = true
    try {
      const result = await hikariRequest<'/api/v3/user/me/developer/apps/{client_id}', 'patch'>(
        '/api/v3/user/me/developer/apps/{client_id}',
        { method: 'patch', path: { client_id: props.app.client_id }, body },
      )
      if (result.client_secret) {
        emit('rotated', { client_id: result.client_id, client_secret: result.client_secret })
      }
      emit('changed')
    } finally {
      busy.value = false
    }
  }
</script>

<template>
  <Section class="py-6 first:pt-0 last:pb-0">
    <Stack gap="md">
      <Heading :level="3" size="base">{{ t('developer.console.form') }}</Heading>

      <RadioGroup
        :model-value="current"
        :options="formOptions"
        :disabled="busy"
        orientation="horizontal"
        block
        :aria-label="t('developer.console.form')"
        @update:model-value="confirmSwitch"
      />

      <FormField
        v-if="confidential"
        :label="t('developer.app.clientType.authMethod')"
        :description="t('developer.app.clientType.authMethodHint')"
      >
        <Select
          :model-value="app.token_endpoint_auth_method"
          :options="authMethodOptions"
          :disabled="busy"
          class="sm:w-80"
          @update:model-value="value => save({ token_endpoint_auth_method: String(value) })"
        >
          <template #option="{ option }">
            <Stack as="span" gap="none">
              <Text as="span" size="sm" class="font-mono">{{ option.label }}</Text>
              <Text as="span" size="xs" tone="muted">{{ option.hint }}</Text>
            </Stack>
          </template>
        </Select>
      </FormField>
    </Stack>
  </Section>
</template>

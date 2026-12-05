<script setup lang="ts">
  import {
    Button,
    Code,
    CopyButton,
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Heading,
    Inline,
    Section,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { RotateCcwKey } from '@lucide/vue'
  import type { DeveloperAppPageData } from '~~/server/api/pages/developers/console/apps/[clientId].get'

  defineOptions({ name: 'DeveloperConsoleAppCredentialsPanel' })

  const props = defineProps<{
    app: DeveloperAppPageData['app']
    oauth: DeveloperAppPageData['oauth']
  }>()
  const emit = defineEmits<{ rotated: [secret: { client_id: string; client_secret: string }] }>()

  const { confirm } = useHikariConfirm()
  const busy = ref(false)

  const { t, d } = useLocaleText()
  const createdAt = computed(() => d(new Date(props.app.created_at), 'numeric'))
  const confidential = computed(() => props.app.client_type === 'confidential')
  const authCodeEnabled = computed(() => props.app.grant_types.includes('authorization_code'))

  function confirmRotate() {
    confirm({
      title: t('developer.app.credentials.rotate'),
      description: t('developer.app.credentials.rotateDescription'),
      confirmText: t('developer.app.credentials.rotateConfirm'),
      tone: 'danger',
      onConfirm: () => rotate(),
    })
  }

  async function rotate() {
    busy.value = true
    try {
      const result = await hikariRequest<
        '/api/v3/user/me/developer/apps/{client_id}/secret',
        'post'
      >('/api/v3/user/me/developer/apps/{client_id}/secret', {
        method: 'post',
        path: { client_id: props.app.client_id },
      })
      emit('rotated', { client_id: result.client_id, client_secret: result.client_secret })
    } finally {
      busy.value = false
    }
  }
</script>

<template>
  <Section class="py-6 first:pt-0 last:pb-0">
    <Stack gap="md">
      <Inline gap="md" align="center" justify="between">
        <Heading :level="3" size="base">{{ t('developer.app.credentials.title') }}</Heading>
        <Button
          v-if="confidential"
          variant="outline"
          tone="neutral"
          :loading="busy"
          @click="confirmRotate"
        >
          <template #icon><RotateCcwKey /></template>
          {{ t('developer.app.credentials.rotate') }}
        </Button>
        <Text v-else as="span" size="xs" tone="muted">
          {{ t('developer.app.credentials.publicClient') }}
        </Text>
      </Inline>

      <DescriptionList>
        <DescriptionTerm>client_id</DescriptionTerm>
        <DescriptionDetails>
          <Inline as="span" gap="xs" align="center">
            <Code>{{ app.client_id }}</Code>
            <CopyButton
              :text="app.client_id"
              :label="t('developer.app.credentials.copyClientId')"
              size="sm"
            />
          </Inline>
        </DescriptionDetails>

        <template v-if="authCodeEnabled">
          <DescriptionTerm>{{
            t('developer.app.credentials.authorizationEndpoint')
          }}</DescriptionTerm>
          <DescriptionDetails>
            <Code class="min-w-0 truncate">{{ oauth.authorization_endpoint }}</Code>
          </DescriptionDetails>
          <DescriptionTerm>{{ t('developer.app.credentials.tokenEndpoint') }}</DescriptionTerm>
          <DescriptionDetails>
            <Code class="min-w-0 truncate">{{ oauth.token_endpoint }}</Code>
          </DescriptionDetails>
        </template>

        <DescriptionTerm>{{ t('developer.app.credentials.createdAt') }}</DescriptionTerm>
        <DescriptionDetails>{{ createdAt }}</DescriptionDetails>
      </DescriptionList>

      <Text v-if="authCodeEnabled" size="xs" tone="muted">
        {{ t('developer.app.credentials.pkce') }}
      </Text>
    </Stack>
  </Section>
</template>

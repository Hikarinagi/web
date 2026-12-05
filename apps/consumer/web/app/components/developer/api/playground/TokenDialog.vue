<script setup lang="ts">
  import {
    Button,
    Callout,
    CodeBlock,
    Dialog,
    Divider,
    Form,
    FormField,
    Link,
    Stack,
    Text,
    Textarea,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { useApiToken } from '~/features/developer/useApiToken'
  import {
    playgroundTokenSchema,
    type PlaygroundTokenValues,
  } from '~/features/developer/schemas/playground.schema'
  import type { DevelopersGuidePageData } from '~~/server/api/pages/developers/guide.get'

  defineOptions({ name: 'DeveloperApiPlaygroundTokenDialog' })

  defineProps<{ scopes: string[] }>()
  const open = defineModel<boolean>('open', { default: false })
  const { t } = useLocaleText()
  const { token, configured, save, clear } = useApiToken()

  const form = ref<InstanceType<typeof Form>>()
  const values = reactive<PlaygroundTokenValues>({ token: '' })

  const { data: guide, execute } = useHikariApiData<DevelopersGuidePageData>(
    '/api/pages/developers/guide',
    { lazy: true, server: false, immediate: false, watch: false, toast: false },
  )
  const exchange = computed(() => guide.value?.snippets.app_token)

  watch(open, next => {
    if (!next) return
    form.value?.reset()
    values.token = token.value
    if (!guide.value) void execute()
  })

  function onSubmit(data: PlaygroundTokenValues) {
    save(data.token)
    open.value = false
  }

  function reset() {
    clear()
    values.token = ''
    open.value = false
  }
</script>

<template>
  <Dialog v-model:open="open" :title="t('developer.playground.token.title')" size="lg">
    <template #content>
      <Stack gap="md">
        <Callout tone="info">
          <Text size="sm">{{ t('developer.playground.token.storage') }}</Text>
        </Callout>

        <DeveloperApiPlaygroundAppPicker
          v-if="guide"
          :authorization-endpoint="guide.authorization_endpoint"
          :scopes
        />

        <Divider :label="t('developer.playground.token.or')" />

        <Stack gap="sm">
          <Text as="p" size="sm" tone="muted">
            <LocaleMessage keypath="developer.playground.token.server">
              <template #console>
                <Link :as="NuxtLink" to="/developers/console" underline>{{
                  t('developer.playground.console')
                }}</Link>
              </template>
            </LocaleMessage>
          </Text>
          <CodeBlock v-if="exchange" :code="exchange.code" :html="exchange.html" />
        </Stack>

        <Form
          ref="form"
          :values="values"
          :rules="playgroundTokenSchema"
          @submit="onSubmit as (data: unknown) => void"
        >
          <FormField
            name="token"
            label="access token"
            :description="t('developer.playground.token.description')"
          >
            <Textarea
              v-model="values.token"
              :autosize="{ minRows: 3, maxRows: 6 }"
              autocomplete="off"
              autocapitalize="off"
              autocorrect="off"
              spellcheck="false"
              data-1p-ignore
              data-lpignore="true"
              :placeholder="t('developer.playground.token.placeholder')"
              class="font-mono text-xs"
            />
          </FormField>
        </Form>
      </Stack>
    </template>

    <template #footer>
      <Button v-if="configured" variant="ghost" tone="danger" @click="reset">
        {{ t('common.clear') }}
      </Button>
      <Button variant="soft" tone="neutral" @click="open = false">{{ t('common.cancel') }}</Button>
      <Button @click="form?.submit()">{{ t('common.save') }}</Button>
    </template>
  </Dialog>
</template>

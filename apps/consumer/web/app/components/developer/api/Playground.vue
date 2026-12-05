<script setup lang="ts">
  import {
    Button,
    Card,
    Code,
    CopyButton,
    Divider,
    Form,
    FormField,
    FormLayout,
    Inline,
    Tag,
    Text,
    Textarea,
  } from '@hina-ui/vue'
  import { KeyRound } from '@lucide/vue'
  import type { ReferenceOperation } from '~~/server/features/developer/reference'
  import { useApiToken } from '~/features/developer/useApiToken'
  import { usePlayground } from '~/features/developer/usePlayground'

  defineOptions({ name: 'DeveloperApiPlayground' })
  const props = defineProps<{ operation: ReferenceOperation; base: string }>()

  const { t } = useLocaleText()
  const { configured, preview, source } = useApiToken()
  const settingsOpen = ref(false)

  const {
    values,
    rules,
    bodyField,
    bodyText,
    pathParams,
    queryParams,
    acceptsBody,
    requestUrl,
    curl,
    pending,
    result,
    send,
  } = usePlayground(
    () => props.operation,
    () => props.base,
  )
</script>

<template>
  <Card :padded="false" class="overflow-hidden">
    <Inline
      gap="sm"
      align="center"
      justify="between"
      class="border-b border-line bg-subtle px-4 py-2.5"
    >
      <Inline gap="sm" align="center" class="min-w-0">
        <Tag :tone="configured ? 'success' : 'neutral'" size="sm">
          {{
            t(configured ? 'developer.playground.configured' : 'developer.playground.unconfigured')
          }}
        </Tag>
        <Code v-if="configured" class="text-xs">{{ preview }}</Code>
        <Text v-if="configured && source" as="span" size="xs" tone="muted" class="truncate">
          {{ t('developer.playground.source', { source }) }}
        </Text>
        <Text v-if="!configured" as="span" size="xs" tone="muted">
          {{ t('developer.playground.needToken') }}
        </Text>
      </Inline>
      <Button
        variant="ghost"
        tone="neutral"
        size="sm"
        class="shrink-0"
        @click="settingsOpen = true"
      >
        <template #icon><KeyRound /></template>
        {{ configured ? t('common.replace') : t('developer.playground.setToken') }}
      </Button>
    </Inline>

    <Form :values="values" :rules="rules" :disabled="!configured" class="gap-5 p-4" @submit="send">
      <FormLayout
        v-if="pathParams.length"
        :legend="t('developer.playground.pathParams')"
        orientation="horizontal"
        description-placement="label"
        label-width="9rem"
      >
        <DeveloperApiPlaygroundField
          v-for="param in pathParams"
          :key="param.name"
          v-model="values[param.name]!"
          :param="param"
        />
      </FormLayout>

      <FormLayout
        v-if="queryParams.length"
        :legend="t('developer.api.params')"
        :description="t('developer.playground.emptyParams')"
        orientation="horizontal"
        description-placement="label"
        label-width="9rem"
      >
        <DeveloperApiPlaygroundField
          v-for="param in queryParams"
          :key="param.name"
          v-model="values[param.name]!"
          :param="param"
        />
      </FormLayout>

      <FormLayout v-if="acceptsBody" :legend="t('developer.api.request')">
        <FormField :name="bodyField">
          <Textarea
            v-model="bodyText"
            :autosize="{ minRows: 4 }"
            :aria-label="t('developer.playground.bodyJson')"
            class="font-mono text-xs"
          />
        </FormField>
      </FormLayout>

      <Inline gap="sm" align="center" :wrap="false">
        <Code class="min-w-0 flex-1 truncate text-xs">{{ operation.method }} {{ requestUrl }}</Code>
        <CopyButton :text="curl" :label="t('developer.playground.copyCurl')" class="shrink-0" />
        <Button type="submit" :loading="pending" :disabled="!configured" class="shrink-0">
          {{ t('developer.playground.send') }}
        </Button>
      </Inline>
    </Form>

    <template v-if="result">
      <Divider />
      <DeveloperApiPlaygroundResult :result="result" class="p-4" />
    </template>

    <DeveloperApiPlaygroundTokenDialog v-model:open="settingsOpen" :scopes="operation.scopes" />
  </Card>
</template>

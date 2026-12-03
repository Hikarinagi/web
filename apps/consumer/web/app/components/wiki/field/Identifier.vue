<script setup lang="ts">
  import { Inline, Input, Select } from '@hina-ui/vue'
  import type { PropertyDefinition, ValueDraft } from '~/features/wiki/editor/draft'
  import { codeLabel } from '~/features/wiki/values'

  defineOptions({ name: 'WikiFieldIdentifier' })

  const props = defineProps<{ definition: PropertyDefinition; label: string }>()
  const model = defineModel<ValueDraft>({ required: true })
  const { t } = useLocaleText()

  const patch = (fields: Partial<ValueDraft>) => (model.value = { ...model.value, ...fields })
  const codes = computed(() =>
    (props.definition.codes ?? []).map(value => ({
      value,
      label: codeLabel(props.definition.property, value),
    })),
  )
  const url = computed(() => props.definition.shape === 'url')
  const scoped = (code: string | null) =>
    code !== null && props.definition.scoped_codes.includes(code)

  function recode(value: unknown) {
    const code = value ? String(value) : null
    patch({ code, target: scoped(code) ? model.value.target : null })
  }
</script>

<template>
  <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
    <Select
      v-if="codes.length"
      :model-value="model.code"
      :options="codes"
      :clearable="definition.optional_code"
      :aria-label="t('wiki.identifier.kind')"
      :placeholder="t('wiki.identifier.kind')"
      class="w-40 shrink-0"
      @update:model-value="recode"
    />
    <WikiFieldTarget
      v-if="scoped(model.code)"
      :model-value="model.target ?? null"
      :types="definition.targets"
      :label="t('wiki.identifier.platform')"
      :placeholder="t('wiki.identifier.platformSearch')"
      class="min-w-0 flex-1"
      @update:model-value="target => patch({ target })"
    />
    <Input
      :model-value="model.text ?? ''"
      :type="url ? 'url' : 'text'"
      :inputmode="url ? 'url' : undefined"
      :placeholder="url ? 'https://' : undefined"
      :aria-label="label"
      class="min-w-0 flex-1"
      @update:model-value="value => patch({ text: String(value) || null })"
    />
  </Inline>
</template>

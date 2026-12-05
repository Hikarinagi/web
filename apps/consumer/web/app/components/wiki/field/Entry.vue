<script setup lang="ts">
  import { Inline, Input, Select } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { FieldInvalid } from '~/features/wiki/composables/useValueCheck'
  import { composer } from '~/features/wiki/editor/compose'
  import type { PropertyDefinition, ValueDraft } from '~/features/wiki/editor/draft'
  import { kindLabel } from '~/features/wiki/editor/problems'
  import { codeLabel, relationPhrase } from '~/features/wiki/values'

  defineOptions({ name: 'WikiFieldEntry' })

  const props = defineProps<{
    entry: number
    definition: PropertyDefinition
    label: string
    invalid?: FieldInvalid
  }>()
  const model = defineModel<ValueDraft>({ required: true })
  const { t } = useLocaleText()
  const parts = composer(inject(ENTRY_EDITOR)!)

  const patch = (fields: Partial<ValueDraft>) => (model.value = { ...model.value, ...fields })
  const target = computed({
    get: () => model.value.target,
    set: value => patch({ target: value }),
  })
  const choices = computed(() => {
    const [path, own] = props.definition.agree
    const [type] = props.definition.targets
    if (path?.length !== 2 || path[0] !== props.definition.property || own?.length !== 1 || !type)
      return null
    const anchor = parts.first(props.entry, own[0]!)?.target?.id
    if (anchor === undefined) return null
    return parts
      .entriesOf(type)
      .filter(item => parts.first(item.id, path[1]!)?.target?.id === anchor)
      .map(item => ({
        value: item.id,
        label: parts.first(item.id, 'TITLE')?.text || t('wiki.check.untitled'),
        target: { id: item.id, type, label: parts.first(item.id, 'TITLE')?.text ?? '' },
      }))
  })
  const related = computed(
    () =>
      props.definition.property === 'GAME_RELATION' ||
      props.definition.property === 'SERIES_RELATION',
  )
  const placeholder = computed(() => kindLabel(props.definition))
  const codes = computed(() =>
    (props.definition.codes ?? []).map(value => ({
      value,
      label: related.value
        ? relationPhrase(props.definition.property, value, 'other')
        : codeLabel(props.definition.property, value),
    })),
  )
  const both = computed(() => codes.value.length > 0 && props.definition.note)
</script>

<template>
  <Inline
    gap="sm"
    align="center"
    :wrap="false"
    :class="cn('min-w-0', both ? '@max-xl:flex-wrap' : '@max-md:flex-wrap')"
  >
    <Select
      v-if="choices"
      :model-value="target?.id ?? null"
      :options="choices"
      :aria-label="label"
      :placeholder="label"
      class="min-w-0 flex-1"
      @update:model-value="
        value => (target = choices?.find(item => item.value === value)?.target ?? null)
      "
    />
    <WikiFieldTarget
      v-else
      v-model="target"
      :types="definition.targets"
      :label="label"
      :class="cn('min-w-0 flex-1', both ? '@max-xl:basis-full' : '@max-md:basis-full')"
    />
    <Select
      v-if="codes.length"
      :model-value="model.code"
      :options="codes"
      :clearable="definition.optional_code"
      :aria-label="placeholder"
      :placeholder="placeholder"
      :invalid="invalid?.code"
      :class="cn('w-36 shrink-0', both ? '@max-xl:flex-1' : '@max-md:flex-1')"
      @update:model-value="value => patch({ code: value ? String(value) : null })"
    />
    <Input
      v-if="definition.note"
      :model-value="model.text ?? ''"
      :aria-label="t('wiki.entry.note')"
      :placeholder="t('wiki.entry.note')"
      :class="cn('w-40 shrink-0', both ? '@max-xl:flex-1' : '@max-md:flex-1')"
      @update:model-value="value => patch({ text: String(value) || null })"
    />
  </Inline>
</template>

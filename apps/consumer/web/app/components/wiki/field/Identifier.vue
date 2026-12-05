<script setup lang="ts">
  import { linkCode } from '@hikarinagi/shared'
  import { Inline, Input, Select } from '@hina-ui/vue'
  import type { FieldInvalid } from '~/features/wiki/composables/useValueCheck'
  import type { PropertyDefinition, ValueDraft } from '~/features/wiki/editor/draft'
  import { kindLabel } from '~/features/wiki/editor/problems'
  import { codeLabel } from '~/features/wiki/values'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiFieldIdentifier' })

  const props = defineProps<{
    definition: PropertyDefinition
    label: string
    invalid?: FieldInvalid
  }>()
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
  const kind = computed(() => kindLabel(props.definition))
  const scoped = (code: string | null) =>
    code !== null && props.definition.scoped_codes.includes(code)

  function recode(value: unknown) {
    const code = value ? String(value) : null
    patch({ code, target: scoped(code) ? model.value.target : null })
  }

  const pasted = ref(false)

  function fill(text: string | null) {
    const link = url.value || !text ? null : linkCode(text)
    if (link?.text && props.definition.codes?.includes(link.code))
      patch({
        code: link.code,
        text: link.text,
        target: scoped(link.code) ? model.value.target : null,
      })
    else patch({ text })
  }

  function retext(value: unknown) {
    const text = String(value) || null
    if (pasted.value) fill(text)
    else patch({ text })
    pasted.value = false
  }
</script>

<template>
  <Inline gap="sm" align="center" :wrap="false" class="min-w-0 @max-md:flex-wrap">
    <Select
      v-if="codes.length"
      :model-value="model.code"
      :options="codes"
      :clearable="definition.optional_code"
      :aria-label="kind"
      :placeholder="kind"
      :invalid="invalid?.code"
      class="w-40 shrink-0 @max-md:flex-1"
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
      :invalid="invalid?.text"
      :class="cn('min-w-0 flex-1', codes.length && '@max-md:basis-full')"
      @update:model-value="retext"
      @paste="pasted = true"
      @change="fill(($event.target as HTMLInputElement).value || null)"
    />
  </Inline>
</template>

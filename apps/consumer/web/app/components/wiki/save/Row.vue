<script setup lang="ts">
  import { Button, Inline, Select, Stack, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { DeprecationReason, EditableEntry, ValueDraft } from '~/features/wiki/editor/draft'
  import type { ReviewRow } from '~/features/wiki/editor/review'
  import { RATING_KEYS } from '~/utils/media/image'
  import { qualifierText, reasonLabel, valueText } from '~/features/wiki/value-text'
  import { CHOSEN_REASONS, LONG_PROPERTIES } from '~/features/wiki/values'
  import type { MessageKey } from '~~/i18n/keys'

  defineOptions({ name: 'WikiSaveRow' })

  const props = defineProps<{ row: ReviewRow; type: EditableEntry['type'] }>()
  const editor = inject(ENTRY_EDITOR)!
  const { t } = useLocaleText()

  const describe = (value: ValueDraft | null) => {
    if (!value) return ''
    const qualifier = qualifierText(value)
    const text =
      valueText({ ...value, property: props.row.property }, props.type) || t('wiki.field.blank')
    return qualifier ? t('wiki.field.qualified', { text, qualifier }) : text
  }
  const after = computed(() =>
    props.row.state === 'removed' || props.row.state === 'moved_out'
      ? ''
      : describe(props.row.value),
  )
  const before = computed(() => {
    if (props.row.state === 'added' || props.row.state === 'restored') return ''
    const text = describe(props.row.before ?? props.row.value)
    return props.row.state === 'moved_in' && text === after.value ? '' : text
  })
  const linked = computed(() => {
    const target = props.row.value.target
    if (!target || target.id === props.row.before?.target?.id) return null
    if (props.row.property === 'CHARACTER')
      return target.id < 0
        ? t('wiki.compose.detachedNote')
        : t('wiki.compose.linkedNote', { name: target.label })
    return props.row.shape === 'credit'
      ? t('wiki.compose.creditNote', { name: target.label })
      : null
  })
  const reasons = CHOSEN_REASONS.map(value => ({ value, label: reasonLabel(value) }))
  function choose(value: string | number | null | undefined) {
    if (value) editor.reason(props.row.id, String(value) as DeprecationReason)
  }
  const level = (field: keyof typeof RATING_KEYS, value: number | null) => {
    if (value === null) return t('wiki.field.rating.unrated')
    const key = RATING_KEYS[field][value]
    return key && t(key)
  }
  const NOTES: Partial<Record<ReviewRow['state'], MessageKey>> = {
    restored: 'wiki.save.restored',
    moved_out: 'wiki.field.state.moved_out',
    moved_in: 'wiki.field.state.moved_in',
  }
  const note = computed(() => {
    const key = NOTES[props.row.state]
    return key ? t(key) : null
  })
</script>

<template>
  <Inline
    gap="md"
    align="start"
    :wrap="false"
    class="border-b border-line px-4 py-3 last:border-b-0"
  >
    <Text size="sm" tone="muted" class="w-24 shrink-0">{{ row.label }}</Text>
    <Stack gap="xs" class="min-w-0 flex-1">
      <Text v-if="row.ordered.length" size="sm">
        {{ t('wiki.save.ordered', { count: row.ordered.length }) }}
      </Text>
      <WikiDiffImages
        v-else-if="row.shape === 'image'"
        :before="row.state === 'added' ? null : (row.before?.media ?? null)"
        :after="row.state === 'removed' ? null : row.value.media"
      />
      <WikiDiffLines
        v-else-if="LONG_PROPERTIES.includes(row.property) && row.state === 'changed'"
        :before="row.before?.text ?? ''"
        :after="row.value.text ?? ''"
      />
      <WikiDiffText v-else :before="before" :after="after" />
      <Text v-if="linked" size="xs" tone="muted">{{ linked }}</Text>
      <Text v-if="note" size="xs" tone="muted">{{ note }}</Text>
      <Text v-if="row.rating" size="xs" tone="muted">
        {{
          t('wiki.save.rating', {
            sexualBefore: level('sexual', row.rating.before.sexual),
            sexualAfter: level('sexual', row.rating.after.sexual),
            violenceBefore: level('violence', row.rating.before.violence),
            violenceAfter: level('violence', row.rating.after.violence),
          })
        }}
      </Text>
      <Select
        v-if="row.state === 'removed'"
        :model-value="row.reason"
        :options="reasons"
        :aria-label="t('wiki.save.reason')"
        :placeholder="t('wiki.save.reason')"
        :invalid="!row.reason"
        class="w-48"
        @update:model-value="choose"
      />
      <WikiSaveSource
        v-if="
          row.state === 'removed' && (row.reason === 'CONTRADICTED' || row.reason === 'WRONG_ENTRY')
        "
        :id="row.id"
      />
    </Stack>
    <Button
      variant="link"
      size="sm"
      class="shrink-0"
      @click="row.ordered.length ? editor.unorder(row.ordered) : editor.revert(row.id)"
    >
      {{ row.state === 'removed' ? t('wiki.save.restored') : t('wiki.relation.undo') }}
    </Button>
  </Inline>
</template>

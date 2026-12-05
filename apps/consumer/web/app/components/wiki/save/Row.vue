<script setup lang="ts">
  import { Button, Inline, Select, Stack, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { DeprecationReason, EditableEntry, ValueDraft } from '~/features/wiki/editor/draft'
  import type { ReviewRow } from '~/features/wiki/editor/review'
  import { RATING_KEYS } from '~/utils/media/image'
  import { qualifierText, reasonLabel, valueText } from '~/features/wiki/value-text'
  import { CHOSEN_REASONS, LONG_PROPERTIES } from '~/features/wiki/values'

  defineOptions({ name: 'WikiSaveRow' })

  const props = defineProps<{ row: ReviewRow; type: EditableEntry['type'] }>()
  const editor = inject(ENTRY_EDITOR)!
  const { t } = useLocaleText()

  const describe = (value: ValueDraft | null) => {
    if (!value) return ''
    const qualifier = qualifierText(value)
    const text = valueText({ ...value, property: props.row.property }, props.type) || '空'
    return qualifier ? `${text}（${qualifier}）` : text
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
    if (value === null) return '未分级'
    const key = RATING_KEYS[field][value]
    return key && t(key)
  }
  const NOTES: Partial<Record<ReviewRow['state'], string>> = {
    restored: '恢复',
    moved_out: '移到另一个条目',
    moved_in: '从另一个条目移来',
  }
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
      <Text v-if="row.ordered.length" size="sm">调整了 {{ row.ordered.length }} 个值的顺序</Text>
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
      <Text v-if="NOTES[row.state]" size="xs" tone="muted">{{ NOTES[row.state] }}</Text>
      <Text v-if="row.rating" size="xs" tone="muted">
        成人内容 {{ level('sexual', row.rating.before.sexual) }} →
        {{ level('sexual', row.rating.after.sexual) }}，血腥暴力
        {{ level('violence', row.rating.before.violence) }} →
        {{ level('violence', row.rating.after.violence) }}
      </Text>
      <Select
        v-if="row.state === 'removed'"
        :model-value="row.reason"
        :options="reasons"
        aria-label="删除原因"
        placeholder="删除原因"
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
      {{ row.state === 'removed' ? '恢复' : '撤回' }}
    </Button>
  </Inline>
</template>

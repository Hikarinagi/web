<script setup lang="ts">
  import { Panel, RadioGroup, Stack, Text } from '@hina-ui/vue'
  import type { useMergeFlow } from '~/features/wiki/composables/useMergeFlow'
  import { conflictKey } from '~/features/wiki/composables/useMergeFlow'
  import { stateValue } from '~/features/wiki/editor/effects'
  import type { EditPreview } from '~/features/wiki/editor/draft'
  import { qualifierText, valueText } from '~/features/wiki/value-text'

  defineOptions({ name: 'WikiMergeConflicts' })

  const props = defineProps<{ flow: ReturnType<typeof useMergeFlow>; preview: EditPreview }>()
  const { t } = useLocaleText()
  const { definitions } = useWikiDefinitions()

  const labelOf = (id: number) =>
    props.preview.entries.find(entry => entry.entry_id === id)?.label_before ||
    t('wiki.check.untitled')
  const typeOf = (id: number) => props.preview.entries.find(entry => entry.entry_id === id)?.type
  const propertyOf = (entry: number, property: string) =>
    definitions.value
      ?.find(item => item.type === typeOf(entry))
      ?.properties.find(item => item.property === property)?.label ?? property
  const describe = (conflict: EditPreview['merge_conflicts'][number], index: number) => {
    const state = props.flow.stateOf(conflict, conflict.statements[index]!)
    if (!state) return ''
    const owner = index === 0 ? conflict.into : conflict.from
    const shown = stateValue(state, props.preview.refs)
    const qualifier = qualifierText(shown)
    const text = valueText(shown, typeOf(owner) ?? null) || t('wiki.merge.empty')
    return t('wiki.merge.option', {
      entry: labelOf(owner),
      value: qualifier ? t('wiki.merge.qualified', { text, qualifier }) : text,
    })
  }
  const rows = computed(() =>
    props.flow.conflicts.value.map(conflict => ({
      conflict,
      key: conflictKey(conflict),
      title: t('wiki.merge.conflictTitle', {
        entry: labelOf(conflict.into),
        property: propertyOf(conflict.into, conflict.property),
      }),
      options: conflict.statements.map((id, index) => ({
        value: id,
        label: describe(conflict, index),
      })),
    })),
  )
</script>

<template>
  <Panel
    v-if="rows.length"
    :title="t('wiki.merge.conflicts')"
    :description="t('wiki.merge.conflictsHint')"
    :count="rows.length"
  >
    <Stack gap="lg">
      <Stack v-for="row in rows" :key="row.key" gap="sm">
        <Text size="sm" weight="medium" lang="ja">{{ row.title }}</Text>
        <RadioGroup
          :model-value="flow.choices.value[row.key] ?? null"
          :options="row.options"
          lang="ja"
          @update:model-value="value => flow.choose(row.conflict, Number(value))"
        />
      </Stack>
    </Stack>
  </Panel>
</template>

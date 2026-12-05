<script setup lang="ts">
  import type { components } from '@hikarinagi/api-contract/v3'
  import { Stack, Text } from '@hina-ui/vue'
  import type { Withdrawal } from '~/features/wiki/changes'
  import {
    LONG_PROPERTIES,
    sourceText,
    type ComparedStatement,
    type WikiProperty,
  } from '~/features/wiki/values'
  import { qualifierText, reasonLabel, valueText } from '~/features/wiki/value-text'

  defineOptions({ name: 'WikiDiffValue' })

  const props = defineProps<{
    type: components['schemas']['EntryType']
    property: WikiProperty
    before: ComparedStatement | null
    after: ComparedStatement | null
    kept?: boolean
    withdrawal?: Withdrawal | null
  }>()

  const { t } = useLocaleText()
  const describe = (statement: ComparedStatement | null) => {
    if (!statement) return ''
    const qualifier = qualifierText(statement)
    const text = valueText(statement, props.type)
    return qualifier ? t('wiki.merge.qualified', { text, qualifier }) : text
  }
  const removed = (statement: ComparedStatement | null) => statement?.status === 'DEPRECATED'
  const shown = computed(() => ({
    before: removed(props.before) ? '' : describe(props.before),
    after: removed(props.after) ? '' : describe(props.after),
  }))
  const note = computed(() => {
    const reason = props.after?.deprecation_reason
    if (removed(props.after) && !removed(props.before))
      return reason
        ? t('wiki.diff.withdrawnReason', { reason: reasonLabel(reason) })
        : t('wiki.diff.withdrawn')
    if (removed(props.before) && !removed(props.after)) return t('common.restored')
    return null
  })
  const sources = computed(() => {
    const before = props.before ? sourceText(props.before) : ''
    const after = props.after ? sourceText(props.after) : ''
    return before === after ? null : { before, after }
  })
  const images = computed(() => Boolean(props.before?.media ?? props.after?.media))
  const long = computed(() => LONG_PROPERTIES.includes(props.property))
  const unchanged = computed(
    () => !long.value && shown.value.before === shown.value.after && !note.value,
  )
</script>

<template>
  <Stack gap="xs" class="min-w-0 wrap-anywhere">
    <WikiDiffImages
      v-if="images"
      :before="before?.media ?? null"
      :after="removed(after) ? null : (after?.media ?? null)"
    />
    <WikiDiffLines
      v-else-if="long"
      :before="before?.text ?? ''"
      :after="removed(after) ? '' : (after?.text ?? '')"
    />
    <Text v-else-if="unchanged || (!shown.before && !shown.after)" size="sm">
      {{ shown.after || describe(after ?? before) }}
    </Text>
    <WikiDiffText v-else :before="shown.before" :after="shown.after" />
    <Text v-if="note" size="xs" tone="muted">{{ note }}</Text>
    <Text
      v-if="removed(after) && !removed(before) && after?.deprecation_note"
      size="xs"
      tone="muted"
    >
      {{ t('wiki.diff.note', { note: after.deprecation_note }) }}
    </Text>
    <Text v-if="kept" size="xs" tone="danger">{{ t('wiki.diff.kept') }}</Text>
    <Text v-if="sources" size="xs" tone="muted">
      {{
        t('wiki.diff.sources', {
          before: sources.before || t('common.none'),
          after: sources.after || t('common.none'),
        })
      }}
    </Text>
    <WikiDiffWithdrawal v-if="withdrawal" :withdrawal="withdrawal" />
  </Stack>
</template>

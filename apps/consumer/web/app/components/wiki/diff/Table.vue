<script setup lang="ts">
  import type { components } from '@hikarinagi/api-contract/v3'
  import { Empty, Inline, Stack, Text } from '@hina-ui/vue'
  import type { RevisionComparison, Withdrawal } from '~/features/wiki/changes'

  defineOptions({ name: 'WikiDiffTable' })

  const props = defineProps<{
    comparison: RevisionComparison
    type: components['schemas']['EntryType']
    names: Record<string, string>
    reverse?: boolean
    kept?: number[]
    withdrawn?: Withdrawal[]
  }>()

  const { t } = useLocaleText()
  const target = (id: number | null) =>
    id === null ? '' : (props.comparison.entries.find(entry => entry.id === id)?.label ?? '')
  const groups = computed(() =>
    props.comparison.properties
      .filter(change => change.statements.length)
      .map(change => ({
        property: change.property,
        rows: change.statements.map(({ before, after }, index) => {
          const id = after?.id ?? before?.id
          return {
            key: `${change.property}-${id ?? index}`,
            before: props.reverse ? after : before,
            after: props.reverse ? before : after,
            kept: id !== undefined && Boolean(props.kept?.includes(id)),
            withdrawal: props.withdrawn?.find(item => item.statement_id === after?.id) ?? null,
          }
        }),
      })),
  )
  const empty = computed(
    () => !groups.value.length && !props.comparison.deleted && !props.comparison.redirect_id,
  )
</script>

<template>
  <Empty v-if="empty" :title="t('wiki.diff.empty')" />
  <Stack v-else gap="none" align="stretch" class="divide-y divide-line">
    <Inline
      v-if="comparison.deleted"
      gap="md"
      align="start"
      :wrap="false"
      class="px-(--hn-panel-p) py-3"
    >
      <Text size="sm" tone="muted" class="w-28 shrink-0">{{ t('wiki.diff.entry') }}</Text>
      <Text size="sm">
        {{ comparison.deleted.after ? t('wiki.diff.deleteEntry') : t('wiki.diff.restoreEntry') }}
      </Text>
    </Inline>
    <Inline
      v-if="comparison.redirect_id"
      gap="md"
      align="start"
      :wrap="false"
      class="px-(--hn-panel-p) py-3"
    >
      <Text size="sm" tone="muted" class="w-28 shrink-0">{{ t('wiki.diff.mergedInto') }}</Text>
      <WikiDiffText
        :before="target(comparison.redirect_id.before)"
        :after="target(comparison.redirect_id.after)"
      />
    </Inline>
    <Inline
      v-for="group in groups"
      :key="group.property"
      gap="md"
      align="start"
      :wrap="false"
      class="px-(--hn-panel-p) py-3 max-sm:flex-col max-sm:gap-2"
    >
      <Text size="sm" tone="muted" class="w-28 shrink-0 max-sm:w-auto">{{
        names[group.property] ?? group.property
      }}</Text>
      <Stack gap="sm" class="min-w-0 flex-1 max-sm:w-full">
        <WikiDiffValue
          v-for="row in group.rows"
          :key="row.key"
          :type="type"
          :property="group.property"
          :before="row.before"
          :after="row.after"
          :kept="row.kept"
          :withdrawal="row.withdrawal"
        />
      </Stack>
    </Inline>
  </Stack>
</template>

<script setup lang="ts">
  import { Button, Empty, Heading, Inline, Stack } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { castOrderRows, reviewOf, type ReviewGroup } from '~/features/wiki/editor/review'

  defineOptions({ name: 'WikiSaveChanges' })

  const editor = inject(ENTRY_EDITOR)!
  const { t } = useLocaleText()
  const all = computed(() =>
    reviewOf(
      editor.draft.value,
      editor.members.value,
      editor.definitions.value,
      editor.statements.value,
    ),
  )
  const work = computed(() =>
    editor.root === null ? undefined : editor.entries.value.get(editor.root)?.type,
  )
  const orders = computed(() => castOrderRows(all.value, work.value))
  const groups = computed(() => {
    const merged = new Set(orders.value)
    return all.value
      .map(group => ({ ...group, rows: group.rows.filter(row => !merged.has(row)) }))
      .filter(group => group.created || group.rows.length || group.id in editor.draft.value.deleted)
      .map(group =>
        group.id in editor.draft.value.deleted
          ? { ...group, rows: [] as ReviewGroup['rows'] }
          : group,
      )
  })
  const nameOf = (group: ReviewGroup) => {
    const loaded = editor.entries.value.get(group.id)?.label
    if (loaded) return loaded
    const named = group.rows.find(row => ['TITLE', 'NAME'].includes(row.property) && row.value.text)
    return named?.value.text ?? t('common.untitled')
  }
  const titleOf = (group: ReviewGroup) => {
    const type = editor.definitions.value.get(group.type)?.label ?? ''
    const name = nameOf(group)
    if (group.id in editor.draft.value.deleted) return t('wiki.save.deleteType', { type, name })
    return group.created
      ? t('wiki.save.createType', { type, name })
      : t('wiki.save.typed', { type, name })
  }
</script>

<template>
  <Empty v-if="!groups.length && !orders.length" :title="t('wiki.save.empty')" />
  <Stack v-else gap="lg">
    <WikiSaveCastOrder v-if="orders.length" :rows="orders" :game="work === 'GAME'" />
    <Stack v-for="group in groups" :key="group.id" gap="sm">
      <Inline gap="sm" align="baseline" justify="between">
        <Heading :level="3" size="xs" lang="ja">{{ titleOf(group) }}</Heading>
        <Button
          v-if="group.created"
          size="xs"
          variant="ghost"
          tone="neutral"
          @click="editor.uncreate(group.id)"
        >
          {{ t('wiki.release.discard') }}
        </Button>
        <Button
          v-else-if="group.id in editor.draft.value.deleted"
          size="xs"
          variant="ghost"
          tone="neutral"
          @click="editor.erase(group.id, false)"
        >
          {{ t('wiki.frame.undoDelete') }}
        </Button>
      </Inline>
      <Stack
        v-if="group.id in editor.draft.value.deleted"
        gap="xs"
        class="rounded-md border border-line px-4 py-3"
      >
        <WikiSaveSource :entry="group.id" />
      </Stack>
      <Stack v-else gap="none" class="rounded-md border border-line">
        <WikiSaveRow v-for="row in group.rows" :key="row.id" :row="row" :type="group.type" />
      </Stack>
    </Stack>
  </Stack>
</template>

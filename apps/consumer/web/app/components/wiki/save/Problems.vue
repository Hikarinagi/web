<script setup lang="ts">
  import { Alert, Button, Inline, Stack, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { refusalText, uncovered } from '~/features/wiki/editor/issues'
  import { partOf } from '~/features/wiki/editor/parts'
  import type { Problem } from '~/features/wiki/editor/problems'

  defineOptions({ name: 'WikiSaveProblems' })

  const props = defineProps<{ problems: Problem[] }>()
  const editor = inject(ENTRY_EDITOR)!
  const nav = usePageNav()
  const { t } = useLocaleText()

  const typeOf = (id: number) => editor.members.value.find(item => item.id === id)?.type
  const all = computed(() => [
    ...props.problems.map(item => ({
      entry: item.entry,
      property: item.property,
      value: item.id,
      text: item.message,
    })),
    ...editor.issues.value
      .filter(
        uncovered(new Set(props.problems.flatMap(item => (item.id === null ? [] : [item.id])))),
      )
      .map(item => ({
        entry: item.entry,
        property: item.property,
        value: item.value,
        text: refusalText(item.reason),
      })),
  ])
  type Row = (typeof all.value)[number]

  const nameOf = (id: number) => {
    const loaded = editor.entries.value.get(id)?.label
    if (loaded) return loaded
    const titled = ['TITLE', 'NAME'] as const
    for (const property of titled) {
      const text = editor.property(id, property).values[0]?.value.text
      if (text) return text
    }
    return t('wiki.check.untitled')
  }
  const where = (row: Row) => {
    if (row.entry === null) return t('wiki.save.basis')
    const type = typeOf(row.entry)
    const label = row.property
      ? editor.definitions.value
          .get(type ?? 'GAME')
          ?.properties.find(item => item.property === row.property)?.label
      : null
    const place = row.entry === editor.root ? null : nameOf(row.entry)
    if (place && label) return t('wiki.check.place', { entry: place, property: label })
    return place || label || t('wiki.save.basis')
  }

  function go(row: Row) {
    const root = editor.root === null ? undefined : editor.entries.value.get(editor.root)
    const type = row.entry === null ? undefined : typeOf(row.entry)
    if (!root || !type || row.entry === null) return
    const part = partOf(root.type, type, row.property ?? 'TITLE')
    const volume = editor.property(row.entry, 'INCLUDED_VOLUME').values[0]?.value.target?.id
    const selection =
      (type === 'PRODUCT' && part === 'releases') || type === 'VOLUME'
        ? `/${row.entry}`
        : type === 'BOOK' && volume
          ? `/${volume}/${row.entry}`
          : ''
    const path = root.type === 'GAME' || root.type === 'SERIES' ? `/${part}${selection}` : ''
    void nav.push({
      path: `/entries/${root.id}/edit${path}`,
      query: row.value === null ? {} : { focus: String(row.value) },
    })
  }
</script>

<template>
  <Alert :open="all.length > 0" tone="danger" :title="t('wiki.check.title')">
    <Stack gap="xs">
      <Inline v-for="(row, index) in all" :key="index" gap="sm" align="center" :wrap="false">
        <Text as="span" size="sm" class="min-w-0 flex-1">
          {{ t('wiki.check.line', { where: where(row), text: row.text }) }}
        </Text>
        <Button
          v-if="row.entry !== null && editor.root !== null"
          variant="link"
          size="sm"
          class="shrink-0"
          @click="go(row)"
        >
          {{ t('wiki.check.go') }}
        </Button>
      </Inline>
    </Stack>
  </Alert>
</template>

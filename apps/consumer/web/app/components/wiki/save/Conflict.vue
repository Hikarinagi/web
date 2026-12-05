<script setup lang="ts">
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import { Button, Dialog, Inline, SegmentedControl, Skeleton, Stack, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { valueOf, type EditableEntry, type ValueDraft } from '~/features/wiki/editor/draft'
  import { qualifierText, valueText } from '~/features/wiki/value-text'

  defineOptions({ name: 'WikiSaveConflict' })

  type Conflict = ApiData<'/api/v3/wiki/edits/previews', 'post'>['conflicts'][number]

  const props = defineProps<{ conflicts: Conflict[] }>()
  const emit = defineEmits<{ resolved: [] }>()
  const open = defineModel<boolean>('open', { required: true })
  const editor = inject(ENTRY_EDITOR)!

  const fresh = shallowRef<Map<number, EditableEntry>>(new Map())
  const choices = ref<Record<number, 'mine' | 'theirs'>>({})
  const { t } = useLocaleText()
  const options = computed(() => [
    { value: 'mine', label: t('wiki.save.keepMine') },
    { value: 'theirs', label: t('wiki.save.useTheirs') },
  ])

  const describe = (
    value: ValueDraft | null,
    property: EditableEntry['statements'][number]['property'],
    entry: number,
  ) => {
    if (!value) return t('wiki.save.deletedValue')
    const qualifier = qualifierText(value)
    const text = valueText({ ...value, property }, editor.typeOf(entry)) || t('wiki.field.blank')
    return qualifier ? t('wiki.field.qualified', { text, qualifier }) : text
  }
  const rows = computed(() =>
    props.conflicts.flatMap(conflict =>
      conflict.statements.flatMap(id => {
        const start = editor.statements.value.get(id)?.statement
        if (!start) return []
        const now = fresh.value.get(conflict.entry_id)?.statements.find(item => item.id === id)
        const mine =
          id in editor.draft.value.removed
            ? null
            : (editor.draft.value.changed[id] ?? valueOf(start))
        return [
          {
            id,
            entry: conflict.entry_id,
            label:
              editor.definitions.value
                .get(editor.entries.value.get(conflict.entry_id)?.type ?? 'GAME')
                ?.properties.find(item => item.property === start.property)?.label ?? '',
            editor: now?.editor ?? null,
            start: describe(valueOf(start), start.property, conflict.entry_id),
            theirs: now
              ? describe(
                  now.status === 'DEPRECATED' ? null : valueOf(now),
                  start.property,
                  conflict.entry_id,
                )
              : '',
            mine: describe(mine, start.property, conflict.entry_id),
          },
        ]
      }),
    ),
  )

  watch(open, async next => {
    if (!next) return
    choices.value = {}
    const loaded = await Promise.all(
      props.conflicts.map(conflict =>
        hikariRequest('/api/v3/wiki/entries/{id}', { path: { id: conflict.entry_id } }),
      ),
    )
    fresh.value = new Map(loaded.map(entry => [entry.id, entry]))
  })

  function choose(id: number, value: unknown) {
    choices.value = { ...choices.value, [id]: value === 'theirs' ? 'theirs' : 'mine' }
  }

  function apply() {
    for (const row of rows.value)
      if ((choices.value[row.id] ?? 'mine') === 'theirs') editor.revert(row.id)
    for (const entry of fresh.value.values()) editor.rebase(entry.id, entry.revision)
    open.value = false
    emit('resolved')
  }
</script>

<template>
  <Dialog v-model:open="open" :title="t('wiki.save.conflictTitle')" size="md">
    <template #content>
      <Stack v-if="!fresh.size" gap="sm">
        <Skeleton class="h-16" />
      </Stack>
      <Stack v-else gap="lg">
        <Stack v-for="row in rows" :key="row.id" gap="sm">
          <Inline gap="sm" align="center" justify="between">
            <Text size="sm" weight="medium">{{ row.label }}</Text>
            <Inline v-if="row.editor" gap="xs" align="center" :wrap="false">
              <Avatar :user="row.editor" size="sm" />
              <UserName :user="row.editor" class="text-sm" />
            </Inline>
          </Inline>
          <Text size="sm" tone="muted">{{ t('wiki.save.startValue', { value: row.start }) }}</Text>
          <Text size="sm">{{ t('wiki.save.theirValue', { value: row.theirs }) }}</Text>
          <Text size="sm">{{ t('wiki.save.myValue', { value: row.mine }) }}</Text>
          <SegmentedControl
            :model-value="choices[row.id] ?? 'mine'"
            :options="options"
            size="sm"
            class="self-start"
            @update:model-value="value => choose(row.id, value)"
          />
        </Stack>
      </Stack>
    </template>
    <template #footer>
      <Button variant="ghost" tone="neutral" @click="open = false">{{ t('common.cancel') }}</Button>
      <Button :disabled="!fresh.size" @click="apply">{{ t('wiki.save.continue') }}</Button>
    </template>
  </Dialog>
</template>

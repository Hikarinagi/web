<script setup lang="ts">
  import {
    Button,
    Empty,
    IconButton,
    Inline,
    Link,
    Panel,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Text,
  } from '@hina-ui/vue'
  import { Link2, Undo2, X } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useEntryCards } from '~/features/wiki/composables/useEntryCards'
  import { composer } from '~/features/wiki/editor/compose'
  import type { EditableEntry, EntryStatement } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiAppearanceOthers' })

  const side = inject(EDITOR_SIDE, null)
  const open = (id: number) => (side ? side.push(id) : navigateTo(`/entries/${id}/edit`))

  const props = defineProps<{ appearance: number; base: string }>()
  const editor = inject(ENTRY_EDITOR)!
  const parts = composer(editor)
  const { t } = useLocaleText()
  const live = (entry: EditableEntry, property: EntryStatement['property']) =>
    entry.statements.filter(item => item.property === property && item.status !== 'DEPRECATED')
  const siblings = computed(() =>
    [...editor.entries.value.values()].filter(
      entry =>
        entry.type === 'APPEARANCE' &&
        entry.id !== props.appearance &&
        live(entry, 'CHARACTER').length > 0,
    ),
  )
  const cards = useEntryCards(() => siblings.value.map(entry => entry.id), ['APPEARANCE'])
  const rows = computed(() =>
    siblings.value
      .map(entry => {
        const detached = parts.detachedOf(entry.id)
        return {
          key: entry.id,
          work: live(entry, 'WORK')[0]?.target ?? null,
          name: live(entry, 'NAME')[0]?.text || entry.label,
          voices: live(entry, 'CREDIT').flatMap(item => item.text ?? item.target?.label ?? []),
          detached: detached !== null,
          act: () => (detached === null ? parts.detach(entry.id) : editor.uncreate(detached)),
        }
      })
      .sort(
        (a, b) => (cards.value.get(a.key)?.year ?? 9999) - (cards.value.get(b.key)?.year ?? 9999),
      ),
  )
  const count = computed(() => rows.value.filter(row => !row.detached).length)
</script>

<template>
  <Panel :title="t('wiki.compose.others')" :count="count">
    <template #actions>
      <Button
        size="sm"
        variant="ghost"
        tone="neutral"
        @click="side?.choose({ kind: 'character', appearance })"
      >
        <template #icon><Link2 /></template>
        {{ t('wiki.compose.relink') }}
      </Button>
    </template>
    <Empty v-if="!rows.length" :title="t('wiki.compose.noOthers')" />
    <Table v-else>
      <TableHeader>
        <TableRow>
          <TableHead>{{ t('wiki.compose.work') }}</TableHead>
          <TableHead class="max-sm:hidden">{{ t('wiki.compose.name') }}</TableHead>
          <TableHead class="max-sm:hidden">{{ t('wiki.compose.voice') }}</TableHead>
          <TableHead class="w-12" />
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow
          v-for="row in rows"
          :key="row.key"
          :class="row.detached ? 'bg-danger-soft' : undefined"
        >
          <TableCell class="w-full max-w-0 py-2.5">
            <Stack gap="xs" class="min-w-0">
              <WikiWorkLine
                v-if="row.work"
                :work="row.work"
                :card="cards.get(row.key)"
                link
                :strike="row.detached"
              />
              <Inline gap="md" :wrap="false" class="min-w-0 sm:hidden">
                <Link as="button" type="button" lang="ja" class="text-sm" @click="open(row.key)">
                  {{ row.name }}
                </Link>
                <Text size="sm" lang="ja" truncate :tone="row.voices.length ? undefined : 'muted'">
                  {{
                    row.voices.join(t('wiki.qualifier.listSeparator')) || t('wiki.compose.noVoice')
                  }}
                </Text>
              </Inline>
              <Text v-if="row.detached" size="xs" tone="danger">
                {{ t('wiki.compose.detachedNote') }}
              </Text>
            </Stack>
          </TableCell>
          <TableCell class="py-2.5 whitespace-nowrap max-sm:hidden">
            <Link as="button" type="button" lang="ja" class="text-sm" @click="open(row.key)">
              {{ row.name }}
            </Link>
          </TableCell>
          <TableCell class="py-2.5 whitespace-nowrap max-sm:hidden">
            <Text size="sm" lang="ja" :tone="row.voices.length ? undefined : 'muted'">
              {{
                row.voices.join(t('wiki.qualifier.listSeparator')) || t('wiki.compose.unrecorded')
              }}
            </Text>
          </TableCell>
          <TableCell class="py-2.5">
            <Inline justify="end" align="center" :wrap="false">
              <IconButton
                :label="row.detached ? t('wiki.compose.undoDetach') : t('wiki.compose.detach')"
                variant="ghost"
                tone="neutral"
                size="sm"
                @click="row.act()"
              >
                <Undo2 v-if="row.detached" />
                <X v-else />
              </IconButton>
            </Inline>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </Panel>
</template>

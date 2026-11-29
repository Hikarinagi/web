<script setup lang="ts">
  import {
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
  import { Undo2, X } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useEntryCards } from '~/features/wiki/composables/useEntryCards'
  import type { EditableEntry, EntryStatement } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiAppearanceOthers' })

  const props = defineProps<{ appearance: number; base: string }>()
  const editor = inject(ENTRY_EDITOR)!
  const live = (entry: EditableEntry, property: EntryStatement['property']) =>
    entry.statements.filter(item => item.property === property && item.status !== 'DEPRECATED')
  const siblings = computed(() =>
    [...editor.entries.value.values()].filter(
      entry => entry.type === 'APPEARANCE' && entry.id !== props.appearance,
    ),
  )
  const cards = useEntryCards(() => siblings.value.map(entry => entry.id), ['APPEARANCE'])
  const rows = computed(() =>
    siblings.value
      .map(entry => {
        const detached = editor.draft.value.detached.includes(entry.id)
        return {
          key: entry.id,
          work: live(entry, 'WORK')[0]?.target ?? null,
          name: live(entry, 'NAME')[0]?.text || entry.label,
          voices: live(entry, 'CREDIT').flatMap(item => item.text ?? item.target?.label ?? []),
          detached,
          act: () => editor.detach(entry.id, !detached),
        }
      })
      .sort(
        (a, b) => (cards.value.get(a.key)?.year ?? 9999) - (cards.value.get(b.key)?.year ?? 9999),
      ),
  )
  const count = computed(() => rows.value.filter(row => !row.detached).length)
</script>

<template>
  <Panel title="其他作品中的出场" :count="count">
    <Empty v-if="!rows.length" title="暂无其他作品中的出场" />
    <Table v-else>
      <TableHeader>
        <TableRow>
          <TableHead>作品</TableHead>
          <TableHead class="max-sm:hidden">名字</TableHead>
          <TableHead class="max-sm:hidden">配音</TableHead>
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
                <Link :as="NuxtLink" :to="`/entries/${row.key}/edit`" lang="ja" class="text-sm">
                  {{ row.name }}
                </Link>
                <Text size="sm" lang="ja" truncate :tone="row.voices.length ? undefined : 'muted'">
                  {{ row.voices.join('、') || '配音未记录' }}
                </Text>
              </Inline>
            </Stack>
          </TableCell>
          <TableCell class="py-2.5 whitespace-nowrap max-sm:hidden">
            <Link :as="NuxtLink" :to="`/entries/${row.key}/edit`" lang="ja" class="text-sm">
              {{ row.name }}
            </Link>
          </TableCell>
          <TableCell class="py-2.5 whitespace-nowrap max-sm:hidden">
            <Text size="sm" lang="ja" :tone="row.voices.length ? undefined : 'muted'">
              {{ row.voices.join('、') || '未记录' }}
            </Text>
          </TableCell>
          <TableCell class="py-2.5">
            <Inline justify="end" align="center" :wrap="false">
              <IconButton
                :label="row.detached ? '撤回' : '移出'"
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

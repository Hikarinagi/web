<script setup lang="ts">
  import {
    Button,
    DropdownMenu,
    DropdownMenuItem,
    Empty,
    IconButton,
    Inline,
    Link,
    Panel,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Text,
  } from '@hina-ui/vue'
  import { Ellipsis, Plus, Undo2 } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { useEntryLinks } from '~/features/wiki/composables/useEntryLinks'
  import type { EditableEntry } from '~/features/wiki/editor/draft'
  import type { RelationRow, RelationSide } from '~/features/wiki/editor/relations'
  import type { EditorPanel } from '~/features/wiki/editor/route'
  import { qualifierText } from '~/features/wiki/value-text'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiOrganizationLinks' })

  const pane = inject(EDITOR_SIDE, null)
  const openEntry = (id: number) => (pane ? pane.push(id) : navigateTo(`/entries/${id}/edit`))

  const props = defineProps<{
    entry: EditableEntry
    title: string
    noun: string
    property: 'PARENT' | 'MEMBER'
    side: RelationSide
    panel: EditorPanel
    base: string
  }>()
  const route = useRoute()
  const { t } = useLocaleText()
  const links = useEntryLinks(() => props.entry, props.property, props.side)
  const rows = computed(() =>
    [...links.rows.value].sort((a, b) =>
      a.other.label < b.other.label ? -1 : a.other.label > b.other.label ? 1 : 0,
    ),
  )
  const live = computed(() => rows.value.filter(row => row.state !== 'removed').length)
  const editing = ref<RelationRow | null>(null)
  const open = computed({
    get: () => editing.value !== null,
    set: next => {
      if (!next) editing.value = null
    },
  })
  const TONE: Record<RelationRow['state'], string> = {
    same: '',
    added: 'bg-success-soft',
    changed: 'bg-accent-soft',
    flipped: 'bg-accent-soft',
    removed: 'bg-danger-soft',
  }
  const periodOf = (row: RelationRow) => qualifierText({ ...row.period, part: null })
</script>

<template>
  <Panel :title="title" :count="live">
    <template #actions>
      <Button
        :as="NuxtLink"
        :to="{ path: base, query: { ...route.query, panel } }"
        size="sm"
        variant="ghost"
      >
        <template #icon><Plus /></template>
        {{ t('wiki.organization.add', { title }) }}
      </Button>
    </template>
    <Empty v-if="!rows.length" :title="t('wiki.relation.empty', { title })" />
    <Table v-else>
      <TableHeader>
        <TableRow>
          <TableHead>{{ noun }}</TableHead>
          <TableHead>{{ t('wiki.organization.period') }}</TableHead>
          <TableHead class="w-12" />
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in rows" :key="row.key" :class="TONE[row.state]">
          <TableCell class="w-full max-w-0 py-2.5">
            <Link
              as="button"
              type="button"
              lang="ja"
              :class="cn('truncate text-sm', row.state === 'removed' && 'line-through')"
              @click="openEntry(row.other.id)"
            >
              {{ row.other.label || t('common.untitled') }}
            </Link>
          </TableCell>
          <TableCell class="py-2.5 whitespace-nowrap">
            <Text size="sm" :tone="periodOf(row) ? undefined : 'muted'" class="tabular-nums">
              {{ periodOf(row) ?? t('wiki.compose.unrecorded') }}
            </Text>
          </TableCell>
          <TableCell class="py-2.5">
            <Inline justify="end" :wrap="false">
              <IconButton
                v-if="row.state === 'removed'"
                :label="t('wiki.relation.undo')"
                variant="ghost"
                tone="neutral"
                size="sm"
                @click="links.undo(row)"
              >
                <Undo2 />
              </IconButton>
              <DropdownMenu v-else align="end">
                <IconButton
                  :label="t('common.moreActions')"
                  variant="ghost"
                  tone="neutral"
                  size="sm"
                >
                  <Ellipsis />
                </IconButton>
                <template #content>
                  <DropdownMenuItem @select="editing = row">
                    {{ t('wiki.organization.editPeriod') }}
                  </DropdownMenuItem>
                  <DropdownMenuItem v-if="row.state === 'changed'" @select="links.undo(row)">
                    {{ t('wiki.organization.undoChange') }}
                  </DropdownMenuItem>
                  <DropdownMenuItem @select="links.remove(row)">
                    {{ row.state === 'added' ? t('wiki.relation.uncreate') : t('common.delete') }}
                  </DropdownMenuItem>
                </template>
              </DropdownMenu>
            </Inline>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <WikiOrganizationPeriod
      v-model:open="open"
      :row="editing"
      @done="period => editing && links.period(editing, period)"
    />
  </Panel>
</template>

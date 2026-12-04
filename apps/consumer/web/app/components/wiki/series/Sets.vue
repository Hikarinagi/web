<script setup lang="ts">
  import {
    Button,
    Card,
    DropdownMenu,
    DropdownMenuItem,
    Empty,
    IconButton,
    Inline,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import { Ellipsis, Plus } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import { entryState, type EditableEntry } from '~/features/wiki/editor/draft'
  import { originalSet } from '~/features/wiki/editor/sets'
  import { codeLabel } from '~/features/wiki/values'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiSeriesSets' })

  const props = defineProps<{ series: EditableEntry }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const parts = composer(editor)
  const route = useRoute()
  const { t } = useLocaleText()
  const { can } = useCreatorPermissions()
  const deletable = computed(() => can(WIKI_PERMISSIONS.DELETE))
  const owner = (statement: number) => editor.statements.value.get(statement)?.entry
  const within = (id: number, property: 'SERIES' | 'VOLUME_SET', target: number) =>
    parts.first(id, property)?.target?.id === target
  const sets = computed(() =>
    parts
      .entriesOf('VOLUME_SET')
      .filter(entry => within(entry.id, 'SERIES', props.series.id))
      .map(entry => ({
        id: entry.id,
        title: parts.first(entry.id, 'TITLE')?.text || t('wiki.set.untitled'),
        state: entryState(editor.draft.value, owner, entry.id),
      })),
  )

  const original = computed(() => originalSet(parts, props.series.id))

  function factsOf(id: number) {
    const edition = parts.first(id, 'EDITION')?.code
    const statuses = parts.values(
      id === original.value ? props.series.id : id,
      'PUBLICATION_STATUS',
    )
    const status = (statuses.find(item => !item.period_to) ?? statuses[0])?.code
    const total = parts.first(id, 'VOLUME_COUNT')?.number
    const count = parts.entriesOf('VOLUME').filter(item => within(item.id, 'VOLUME_SET', id)).length
    return [
      edition ? codeLabel('EDITION', edition) : '',
      ...parts.values(id, 'CREDIT').map(item => item.text || item.target?.label || ''),
      parts.first(id, 'TRIM_SIZE')?.text ?? '',
      total ? t('wiki.set.declared', { count, total }) : t('wiki.set.collected', { count }),
      status ? codeLabel('PUBLICATION_STATUS', status) : '',
    ]
      .filter(Boolean)
      .join(t('wiki.version.separator'))
  }

  const link = (id: number) => ({
    path: `/entries/${props.series.id}/edit/sets`,
    query: { ...route.query, side: String(id) },
  })

  function add() {
    const id = parts.create('VOLUME_SET', [
      ['SERIES', { target: { id: props.series.id, type: 'SERIES', label: props.series.label } }],
      ['TITLE', {}],
    ])
    side.open(id)
  }

  function erase(id: number, on: boolean) {
    parts.erase(id, on)
    if (on && side.top.value === id) side.close()
  }
</script>

<template>
  <Stack gap="sm">
    <Inline gap="sm" align="center" justify="between">
      <Text size="sm" tone="muted">{{ t('wiki.set.count', { count: sets.length }) }}</Text>
      <Button size="sm" variant="outline" tone="neutral" @click="add">
        <template #icon><Plus /></template>
        {{ t('wiki.set.add') }}
      </Button>
    </Inline>
    <Card v-if="sets.length" :padded="false" class="p-1">
      <Stack gap="xs">
        <WikiEditorRow
          v-for="set in sets"
          :key="set.id"
          :label="set.title"
          :to="link(set.id)"
          :state="set.state"
          :active="side.isOpen(set.id)"
        >
          <Stack gap="none" class="min-w-0 flex-1">
            <Text
              size="sm"
              weight="medium"
              lang="ja"
              :class="cn('min-w-0', set.state === 'deleted' && 'line-through')"
            >
              {{ set.title }}
            </Text>
            <Text v-if="factsOf(set.id)" size="xs" tone="muted">{{ factsOf(set.id) }}</Text>
          </Stack>
          <template v-if="set.id < 0 || deletable" #menu>
            <DropdownMenu align="end">
              <IconButton :label="t('wiki.set.more')" variant="ghost" tone="neutral" size="sm">
                <Ellipsis />
              </IconButton>
              <template #content>
                <DropdownMenuItem v-if="set.id < 0" @select="erase(set.id, true)">
                  {{ t('wiki.cast.uncreate') }}
                </DropdownMenuItem>
                <DropdownMenuItem
                  v-else-if="set.state === 'deleted'"
                  @select="erase(set.id, false)"
                >
                  {{ t('wiki.cast.undoDelete') }}
                </DropdownMenuItem>
                <DropdownMenuItem v-else @select="erase(set.id, true)">
                  {{ t('wiki.set.delete') }}
                </DropdownMenuItem>
              </template>
            </DropdownMenu>
          </template>
        </WikiEditorRow>
      </Stack>
    </Card>
    <Empty v-else :title="t('wiki.set.empty')" />
  </Stack>
</template>

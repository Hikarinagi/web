<script setup lang="ts">
  import {
    Button,
    Card,
    DropdownMenu,
    DropdownMenuItem,
    Empty,
    Heading,
    Inline,
    Stack,
  } from '@hina-ui/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import { ChevronDown, Plus } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import { entryState, type EditableEntry } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiGameReleases' })

  const props = defineProps<{ game: EditableEntry }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const parts = composer(editor)
  const route = useRoute()
  const { can } = useCreatorPermissions()
  const deletable = computed(() => can(WIKI_PERMISSIONS.DELETE))
  const base = computed(() => `/entries/${props.game.id}/edit/releases`)
  const { t } = useLocaleText()
  const titleOf = (id: number) => parts.first(id, 'TITLE')?.text || '未命名的发行版本'
  const releases = computed(() =>
    parts
      .entriesOf('PRODUCT')
      .filter(entry =>
        editor
          .property(entry.id, 'INCLUDED_GAME')
          .values.some(
            item =>
              item.state !== 'removed' &&
              item.state !== 'moved_out' &&
              item.value.target?.id === props.game.id,
          ),
      )
      .map(entry => ({ id: entry.id, date: parts.first(entry.id, 'RELEASE_DATE')?.date ?? '' }))
      .sort(
        (a, b) =>
          Number(!a.date) - Number(!b.date) ||
          a.date.localeCompare(b.date) ||
          titleOf(a.id).localeCompare(titleOf(b.id)),
      ),
  )
  const stateOf = (id: number) =>
    entryState(editor.draft.value, statement => editor.statements.value.get(statement)?.entry, id)
  const link = (id: number) => ({ path: base.value, query: { ...route.query, side: String(id) } })

  function drop(id: number) {
    parts.erase(id, true)
    if (side.top.value === id) side.close()
  }

  function add() {
    const id = parts.create('PRODUCT', [
      ['INCLUDED_GAME', { target: { id: props.game.id, type: 'GAME', label: props.game.label } }],
      ['TITLE', { text: parts.first(props.game.id, 'TITLE')?.text ?? props.game.label }],
    ])
    side.open(id)
  }

  function copy(source: number) {
    side.open(parts.copy(source, 'PRODUCT'))
  }
</script>

<template>
  <Stack gap="lg">
    <Stack gap="sm">
      <Inline gap="md" align="center" justify="between" class="py-2">
        <Heading :level="2" size="xs" class="shrink-0">
          {{ t('wiki.part.releases') }} {{ releases.length }}
        </Heading>
        <Inline gap="sm">
          <DropdownMenu v-if="releases.length" align="end">
            <Button size="sm" variant="outline" tone="neutral">
              复制已有的发行版本
              <template #trailing><ChevronDown /></template>
            </Button>
            <template #content>
              <DropdownMenuItem v-for="item in releases" :key="item.id" @select="copy(item.id)">
                {{ titleOf(item.id) }}
              </DropdownMenuItem>
            </template>
          </DropdownMenu>
          <Button size="sm" variant="outline" tone="neutral" @click="add">
            <template #icon><Plus /></template>
            新建发行版本
          </Button>
        </Inline>
      </Inline>
      <Card v-if="releases.length" :padded="false" class="p-1">
        <Stack gap="xs">
          <WikiGameReleaseRow
            v-for="item in releases"
            :key="item.id"
            :release="item.id"
            :game="game.id"
            :to="link(item.id)"
            :active="side.isOpen(item.id)"
            :state="stateOf(item.id)"
            :deletable="deletable"
            @erase="on => parts.erase(item.id, on)"
            @drop="drop(item.id)"
          />
        </Stack>
      </Card>
    </Stack>
    <Empty v-if="!releases.length" title="暂无发行版本" />
  </Stack>
</template>

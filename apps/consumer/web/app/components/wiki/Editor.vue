<script setup lang="ts">
  import { Container, IconButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import { PanelLeft } from '@lucide/vue'
  import { EDITOR_SIDE, useEditorSide } from '~/features/wiki/composables/useEditorSide'
  import type { EditorPageData } from '~~/server/api/pages/entries/[id]/edit.get'
  import { editKey } from '~/features/creator/tabs'
  import { dateText } from '~/features/entry/date'
  import { platformLabel } from '~/features/galgame/platforms'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EditableEntry, EntryDefinition, ValueDraft } from '~/features/wiki/editor/draft'
  import { ENTRY_PAGE, type EntryPage } from '~/features/wiki/editor/page'
  import { changedParts } from '~/features/wiki/editor/parts'
  import { editorPath, partsOf, pickQuery } from '~/features/wiki/editor/route'
  import { referenceSections, type ReferenceGroup } from '~/features/wiki/references'

  defineOptions({ name: 'WikiEditor' })

  type Ref = NonNullable<ValueDraft['target']>

  const props = defineProps<{
    entry: EditableEntry
    parts: EditableEntry[]
    owner: Ref | null
    versions: EditorPageData['versions']
    definitions: EntryDefinition[]
    history: EntryPage['history']['value']
    references: ReferenceGroup[]
    watched: boolean
  }>()
  const emit = defineEmits<{ saved: [] }>()
  provide(ENTRY_PAGE, {
    history: computed(() => props.history),
    references: computed(() => props.references),
    watched: computed(() => props.watched),
    refresh: () => emit('saved'),
  })
  const route = useRoute()
  const { t } = useLocaleText()
  const versions = computed<Ref[]>(() =>
    props.versions.map(({ id, type, label, platforms, date, precision }) => ({
      id,
      type,
      label:
        label ||
        [...platforms.map(platformLabel), dateText(date, precision)]
          .filter(Boolean)
          .join(t('wiki.version.separator')) ||
        t(type === 'BOOK' ? 'wiki.version.untitledBook' : 'wiki.version.untitledProduct'),
    })),
  )
  const editor = useEntryEditor({
    key: () => editKey(props.entry.id),
    title: () => props.entry.label || '未命名',
    entries: () => [props.entry, ...props.parts],
    definitions: () => props.definitions,
    versions: () => versions.value,
    root: props.entry.id,
  })
  provide(ENTRY_EDITOR, editor)

  const segments = computed(() => {
    const path = route.params.path
    return Array.isArray(path) ? path : path ? [path] : []
  })
  const path = computed(() => editorPath(props.entry.type, segments.value, route.query))
  const tabs = computed(() =>
    referenceSections(props.references, props.entry.type, props.definitions).length
      ? partsOf(props.entry.type)
      : partsOf(props.entry.type).filter(part => part.key !== 'refs'),
  )
  const changes = computed(() =>
    changedParts(props.entry.type, props.entry.id, editor.review.value, editor.draft.value),
  )
  const count = (type: EditableEntry['type']) =>
    props.parts.filter(item => item.type === type).length +
    editor.draft.value.created.filter(item => item.type === type).length
  const live = (property: EditableEntry['statements'][number]['property']) =>
    editor
      .property(props.entry.id, property)
      .values.filter(item => item.state !== 'removed' && item.state !== 'moved_out').length
  const totals = computed(() => ({
    releases: count('PRODUCT'),
    cast: count('APPEARANCE'),
    volumes: count('VOLUME'),
    sets: count('VOLUME_SET'),
    credits: live('CREDIT'),
    images: live('SAMPLE_IMAGE') + live('TITLE_LOGO'),
    relations: live('GAME_RELATION') + live('SERIES_RELATION') + live('ADAPTATION'),
  }))
  const side = useEditorSide()
  provide(EDITOR_SIDE, side)
  const sideKey = computed(() =>
    side.stack.value.length ? String(side.stack.value[0]) : pickQuery(side.pick.value),
  )
  const drawer = ref(false)
  watch(
    () => route.fullPath,
    () => (drawer.value = false),
  )
  const base = computed(() => {
    const rest = path.value.segments
    return `/entries/${props.entry.id}/edit${rest.length ? `/${rest.join('/')}` : ''}`
  })
  const { canAny } = useCreatorPermissions()
  const readonly = computed(
    () =>
      props.entry.deleted || (Boolean(props.entry.protection) && !canAny(WIKI_PERMISSIONS.PATROL)),
  )
  const previewing = computed(
    () => path.value.panel === 'preview' && props.entry.resource?.kind === 'galgame',
  )
  const definition = computed(() => editor.definitions.value.get(props.entry.type))
  const imageOf = (entry: EditableEntry) =>
    entry.statements.find(
      item =>
        (item.property === 'COVER' || item.property === 'IMAGE') &&
        item.status !== 'DEPRECATED' &&
        item.media,
    )?.media ?? null
  const image = computed(
    () =>
      imageOf(props.entry) ??
      props.parts
        .filter(part => part.type === 'PRODUCT' || part.type === 'BOOK')
        .map(imageOf)
        .find(Boolean) ??
      null,
  )

  const nav = usePageNav()
  function undone(edit: number) {
    emit('saved')
    void nav.query({ panel: null, edit: null, saved: String(edit), undone: '1' }, 'replace')
  }

  useEventListener('beforeunload', event => {
    if (editor.count.value) event.preventDefault()
  })
  const recent = useWikiRecentStore()
  onMounted(() =>
    recent.visit({
      id: props.entry.id,
      type: props.entry.type,
      label: props.entry.label,
      image: image.value,
    }),
  )
</script>

<template>
  <WikiEditorPreview v-if="previewing" :galgame="entry.resource!.id" />
  <WikiEditorColumns
    v-else
    v-model:parts="drawer"
    :open="sideKey !== null"
    :content-key="sideKey ?? ''"
    :title="t('wiki.frame.parts')"
    :page="path.part"
  >
    <template #left="{ rail }">
      <WikiEditorNav
        :entry="entry"
        :type="definition?.label ?? ''"
        :owner="owner"
        :image="image"
        :parts="tabs"
        :current="path.part"
        :changes="changes"
        :totals="totals"
        :rail="rail"
      >
        <template #actions><WikiEditorActions :entry="entry" /></template>
      </WikiEditorNav>
    </template>
    <template #center="{ narrow }">
      <Container size="lg" class="@container py-6">
        <Stack gap="lg">
          <Inline v-if="narrow" gap="sm" align="center" :wrap="false">
            <IconButton
              :label="t('wiki.frame.openParts')"
              variant="outline"
              tone="neutral"
              size="sm"
              @click="drawer = true"
            >
              <PanelLeft />
            </IconButton>
            <Text size="sm" weight="medium" lang="ja" truncate>{{ entry.label }}</Text>
          </Inline>
          <WikiEditorPanels :entry="entry" :panel="path.panel" @changed="emit('saved')" />
          <WikiEditorNotices :base="base" />
          <Stack gap="lg" :inert="readonly || undefined">
            <WikiEditorBody
              v-if="definition"
              :entry="entry"
              :definition="definition"
              :path="path"
              :base="base"
            />
          </Stack>
        </Stack>
      </Container>
    </template>
    <template v-if="!readonly" #footer><WikiEditorSaveBar /></template>
    <template #right><WikiEditorSide /></template>
  </WikiEditorColumns>
  <WikiSaveDrawer @saved="emit('saved')" />
  <WikiEditorUndo :edit="path.edit" @done="undone" />
</template>

<script setup lang="ts">
  import { Button, Page, PageBody, ScrollArea, Stack } from '@hina-ui/vue'
  import { resourceKey } from '~/features/creator/tabs'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EditResult } from '~/features/wiki/composables/useSaveFlow'
  import { emptyValue, type EntryDefinition } from '~/features/wiki/editor/draft'
  import { refOf } from '~/features/wiki/editor/operations'

  defineOptions({ name: 'WikiNewEntry' })

  const props = defineProps<{ definitions: EntryDefinition[] }>()
  const route = useRoute()
  const { typeName } = useWikiDefinitions()
  const nav = usePageNav()
  const { t } = useLocaleText()
  const editor = useEntryEditor({
    key: () => resourceKey(route.path),
    title: () => t('common.newEntry'),
    entries: () => [],
    definitions: () => props.definitions,
  })
  provide(ENTRY_EDITOR, editor)

  const created = computed(
    () => editor.draft.value.created.find(item => item.type !== 'CHARACTER') ?? null,
  )
  const definition = computed(() =>
    created.value ? editor.definitions.value.get(created.value.type) : undefined,
  )
  const releases = computed(() =>
    editor.draft.value.created.filter(
      item => item.type === 'PRODUCT' && item.id !== created.value?.id,
    ),
  )

  function create(type: 'GAME' | 'SERIES' | 'PERSON' | 'ORGANIZATION', name: string) {
    const id = editor.create(type)
    if (name)
      editor.add(id, type === 'GAME' || type === 'SERIES' ? 'TITLE' : 'NAME', {
        ...emptyValue(),
        text: name,
      })
  }

  async function saved(result?: EditResult) {
    const ref = created.value ? refOf(created.value.id).ref : null
    const id = result && ref ? result.created[ref] : null
    if (id) await nav.finish(`/entries/${id}/edit`)
  }
</script>

<template>
  <Stack gap="none" class="h-full min-h-0">
    <ScrollArea class="min-h-0 flex-1">
      <Page :size="created && definition ? 'lg' : 'md'" class="max-md:py-4">
        <WikiPageHead
          :title="
            created
              ? t('wiki.new.createType', { type: typeName(created.type) })
              : t('common.newEntry')
          "
        >
          <template v-if="created" #actions>
            <Button variant="outline" tone="neutral" size="sm" @click="editor.discard()">
              {{ t('wiki.new.again') }}
            </Button>
          </template>
        </WikiPageHead>
        <PageBody>
          <template v-if="created && definition">
            <WikiEditorForm :entry="created" :definition="definition" />
            <WikiNewRelease v-for="item in releases" :key="item.id" :entry="item" />
          </template>
          <WikiNewLookup v-else @create="create" />
        </PageBody>
      </Page>
    </ScrollArea>
    <WikiEditorSaveBar v-if="created && definition" />
  </Stack>
  <WikiSaveDrawer @saved="saved" />
</template>

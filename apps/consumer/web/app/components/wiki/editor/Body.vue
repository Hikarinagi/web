<script setup lang="ts">
  import { Panel } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EditableEntry, EntryDefinition } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiEditorBody' })

  const props = defineProps<{
    entry: EditableEntry
    definition: EntryDefinition
    path: { part: string | null; selection: number[] }
    base: string
  }>()
  const { t } = useLocaleText()
  const editor = inject(ENTRY_EDITOR)!
  const definitions = computed(() => [...editor.definitions.value.values()])
  const credit = computed(() =>
    props.definition.properties.find(item => item.property === 'CREDIT'),
  )
  const others = 'after:wiki.part.images'
  const basic = 'after:wiki.group.basic'
  const LINKS = [
    {
      title: 'wiki.editor.link.parent',
      noun: 'wiki.editor.noun.organization',
      property: 'PARENT',
      side: 'held',
      panel: 'parent',
    },
    {
      title: 'wiki.editor.link.child',
      noun: 'wiki.editor.noun.organization',
      property: 'PARENT',
      side: 'given',
      panel: 'child',
    },
    {
      title: 'common.members',
      noun: 'wiki.editor.noun.person',
      property: 'MEMBER',
      side: 'held',
      panel: 'member',
    },
  ] as const
</script>

<template>
  <Panel v-if="path.part === 'history'" :title="t('wiki.part.history')">
    <WikiEditorSideHistory />
  </Panel>
  <Panel v-else-if="path.part === 'refs'" :title="t('wiki.part.refs')">
    <WikiEditorSideRefs :type="entry.type" :definitions="definitions" />
  </Panel>
  <template v-else-if="entry.type === 'GAME'">
    <WikiGameReleases v-if="path.part === 'releases'" :game="entry" />
    <WikiWorkCast v-else-if="path.part === 'cast'" :work="entry" />
    <WikiWorkCredits
      v-else-if="path.part === 'credits' && credit"
      :entry="entry.id"
      :definition="credit"
      :title="t('wiki.part.credits')"
    />
    <WikiWorkRelations v-else-if="path.part === 'relations'" :work="entry" :base="base" />
    <WikiGameImages v-else-if="path.part === 'images'" :game="entry" />
    <WikiEditorForm v-else :entry="entry" :definition="definition" />
  </template>
  <template v-else-if="entry.type === 'SERIES'">
    <WikiSeriesVolumes
      v-if="path.part === 'volumes'"
      :series="entry"
      :volume="path.selection[0] ?? null"
      :book="path.selection[1] ?? null"
    />
    <WikiSeriesSets v-else-if="path.part === 'sets'" :series="entry" />
    <WikiWorkCredits
      v-else-if="path.part === 'credits' && credit"
      :entry="entry.id"
      :definition="credit"
      :title="t('wiki.part.seriesCredits')"
    />
    <WikiWorkCast v-else-if="path.part === 'cast'" :work="entry" />
    <WikiWorkRelations v-else-if="path.part === 'relations'" :work="entry" :base="base" />
    <WikiEditorForm v-else :entry="entry" :definition="definition" />
  </template>
  <WikiEditorForm v-else :entry="entry" :definition="definition">
    <template v-if="entry.type === 'APPEARANCE'" #[others]>
      <WikiAppearanceOthers :appearance="entry.id" :base="base" />
    </template>
    <template v-else-if="entry.type === 'ORGANIZATION'" #[basic]>
      <WikiOrganizationLinks
        v-for="link in LINKS"
        :key="link.panel"
        :entry="entry"
        :title="t(link.title)"
        :noun="t(link.noun)"
        :property="link.property"
        :side="link.side"
        :panel="link.panel"
        :base="base"
      />
    </template>
  </WikiEditorForm>
</template>

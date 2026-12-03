<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useEntryCards } from '~/features/wiki/composables/useEntryCards'
  import { usePropertyRelations } from '~/features/wiki/composables/usePropertyRelations'
  import { useWorkRelations } from '~/features/wiki/composables/useWorkRelations'
  import type { EditableEntry } from '~/features/wiki/editor/draft'
  import type { RelationRow } from '~/features/wiki/editor/relations'
  import { codeLabel } from '~/features/wiki/values'

  defineOptions({ name: 'WikiWorkRelations' })

  const props = defineProps<{ work: EditableEntry; base: string }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const { t } = useLocaleText()
  const field = (property: string) =>
    editor.definitions.value
      .get(props.work.type)
      ?.properties.find(item => item.property === property)
  const related = computed(() => field('GAME_RELATION'))
  const series = computed(() => field('SERIES_RELATION'))
  const adaptation = computed(() => field('ADAPTATION'))
  const relations = useWorkRelations(() => props.work)
  const seriesRows = usePropertyRelations(() => props.work, 'SERIES_RELATION')
  const adaptations = usePropertyRelations(() => props.work, 'ADAPTATION')
  const cards = useEntryCards(
    () =>
      [...relations.rows.value, ...seriesRows.rows.value, ...adaptations.rows.value].map(
        row => row.other.id,
      ),
    ['GAME', 'SERIES'],
  )
  const sorted = (rows: RelationRow[]) =>
    [...rows].sort(
      (a, b) =>
        (cards.value.get(a.other.id)?.year ?? 9999) - (cards.value.get(b.other.id)?.year ?? 9999) ||
        a.other.id - b.other.id,
    )
  const kinds = (property: 'GAME_RELATION' | 'SERIES_RELATION') =>
    (field(property)?.codes ?? []).map(value => ({ value, label: codeLabel(property, value) }))
  const addTo = (panel: string) => ({ path: props.base, query: { ...route.query, panel } })
</script>

<template>
  <Stack gap="lg">
    <WikiWorkRelationGroup
      v-if="work.type === 'GAME' && related"
      :title="t('wiki.relation.related')"
      :rows="sorted(relations.rows.value)"
      :cards="cards"
      :clauses="related.clauses"
      :add="addTo('relation')"
      :add-label="t('wiki.relation.addRelated')"
      @remove="row => relations.remove(row)"
      @undo="row => relations.undo(row)"
    >
      <template #kind="{ row }">
        <WikiWorkRelationKind
          :row="row"
          :options="kinds('GAME_RELATION')"
          flippable
          @kind="code => relations.kind(row, code)"
          @flip="relations.flip(row)"
        />
      </template>
    </WikiWorkRelationGroup>
    <WikiWorkRelationGroup
      v-if="series"
      :title="t('wiki.relation.series')"
      :rows="sorted(seriesRows.rows.value)"
      :cards="cards"
      :clauses="series.clauses"
      :add="addTo('series')"
      :add-label="t('wiki.relation.addSeries')"
      @remove="row => seriesRows.remove(row)"
      @undo="row => seriesRows.undo(row)"
    >
      <template #kind="{ row }">
        <WikiWorkRelationKind
          :row="row"
          :options="kinds('SERIES_RELATION')"
          @kind="code => seriesRows.kind(row, code)"
        />
      </template>
    </WikiWorkRelationGroup>
    <WikiWorkRelationGroup
      v-if="adaptation"
      :title="t('wiki.relation.adaptation')"
      :rows="sorted(adaptations.rows.value)"
      :cards="cards"
      :clauses="adaptation.clauses"
      :add="addTo('adaptation')"
      :add-label="t('wiki.relation.addAdaptation')"
      @remove="row => adaptations.remove(row)"
      @undo="row => adaptations.undo(row)"
    />
  </Stack>
</template>

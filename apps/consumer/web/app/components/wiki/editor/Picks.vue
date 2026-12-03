<script setup lang="ts">
  import { IconButton, Inline, Select, Text } from '@hina-ui/vue'
  import { ArrowLeftRight } from '@lucide/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { usePropertyRelations } from '~/features/wiki/composables/usePropertyRelations'
  import { useWorkRelations } from '~/features/wiki/composables/useWorkRelations'
  import type { EditableEntry } from '~/features/wiki/editor/draft'
  import type { RelationSide } from '~/features/wiki/editor/relations'
  import type { EditorPanel } from '~/features/wiki/editor/route'
  import type { WikiSearchItem } from '~/features/wiki/entries'
  import { codeLabel, relationLead } from '~/features/wiki/values'

  defineOptions({ name: 'WikiEditorPicks' })

  const props = defineProps<{ entry: EditableEntry; panel: EditorPanel | null }>()
  const editor = inject(ENTRY_EDITOR)!
  const nav = usePageNav()
  const active = usePageActive()
  const { t } = useLocaleText()
  const kind = ref<string | null>(null)
  const side = ref<RelationSide>('given')
  const relations = useWorkRelations(() => props.entry)
  const series = usePropertyRelations(() => props.entry, 'SERIES_RELATION')
  const adaptations = usePropertyRelations(() => props.entry, 'ADAPTATION')
  const config = computed(() => {
    if (props.panel === 'relation' && props.entry.type === 'GAME')
      return {
        property: 'GAME_RELATION' as const,
        title: t('wiki.relation.addRelated'),
        types: ['GAME' as const],
        rows: relations.rows.value,
      }
    if (props.panel === 'series')
      return {
        property: 'SERIES_RELATION' as const,
        title: t('wiki.relation.addSeries'),
        types: ['SERIES' as const],
        rows: series.rows.value,
      }
    if (props.panel === 'adaptation')
      return {
        property: 'ADAPTATION' as const,
        title: t('wiki.relation.addAdaptation'),
        types: ['GAME' as const, 'SERIES' as const],
        rows: adaptations.rows.value,
      }
    return null
  })
  const relating = computed(() => active.value && config.value !== null)
  const last = shallowRef(config.value)
  watch(config, next => {
    if (next) last.value = next
  })
  const shown = computed(() => config.value ?? last.value)
  watch(relating, next => {
    if (!next) return
    kind.value = null
    side.value = 'given'
  })
  const taken = computed(() =>
    (shown.value?.rows ?? []).filter(row => row.state !== 'removed').map(row => row.other.id),
  )
  const kinds = computed(() => {
    const property = shown.value?.property
    if (!property) return []
    return (
      editor.definitions.value
        .get(props.entry.type)
        ?.properties.find(item => item.property === property)?.codes ?? []
    ).map(value => ({ value, label: codeLabel(property, value) }))
  })

  function close() {
    void nav.close(['panel'])
  }

  async function relate(item: WikiSearchItem) {
    const property = config.value?.property
    if (!property || (kinds.value.length && !kind.value)) return
    if (property === 'GAME_RELATION') await relations.add(item, kind.value!, side.value)
    else if (property === 'SERIES_RELATION') series.add(item, kind.value)
    else adaptations.add(item, null)
    close()
  }
</script>

<template>
  <WikiEditorPick
    :open="relating"
    :title="shown?.title ?? ''"
    :types="shown?.types ?? ['GAME']"
    :exclude="[entry.id]"
    :taken="taken"
    :note="t('wiki.relation.taken')"
    :placeholder="t('wiki.relation.search')"
    :confirm="t('wiki.relation.confirm')"
    :ready="!kinds.length || Boolean(kind)"
    :create="shown?.types[0] ?? 'GAME'"
    @close="close"
    @pick="relate"
  >
    <template v-if="kinds.length" #default="{ picked }">
      <Inline v-if="picked" gap="sm" align="center" :wrap="false">
        <Text size="sm" class="w-20 shrink-0">{{ relationLead(kind, side) }}</Text>
        <Select
          v-model="kind"
          :options="kinds"
          :placeholder="t('wiki.relation.kind')"
          :aria-label="t('wiki.relation.kind')"
          class="w-28"
        />
        <IconButton
          v-if="shown?.property === 'GAME_RELATION'"
          :label="t('wiki.relation.flip')"
          variant="ghost"
          tone="neutral"
          size="sm"
          :disabled="kind === 'SAME_SERIES'"
          @click="side = side === 'held' ? 'given' : 'held'"
        >
          <ArrowLeftRight />
        </IconButton>
      </Inline>
    </template>
  </WikiEditorPick>
</template>

<script setup lang="ts">
  import { Affix, Button, Card, Heading, Inline, SearchInput, Stack, Text } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { castFacts, castGroups, placeCast, type CastGroup } from '~/features/wiki/editor/cast'
  import { useEntryCards } from '~/features/wiki/composables/useEntryCards'
  import { composer } from '~/features/wiki/editor/compose'
  import type { EditableEntry } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiWorkCast' })

  const props = defineProps<{ work: EditableEntry }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const route = useRoute()
  const nav = usePageNav()
  const { t } = useLocaleText()
  const parts = composer(editor)
  const COLUMNS = [{ property: 'NAME' }, { property: 'CREDIT' }, { property: 'CAST_ROLE' }] as const
  const game = computed(() => props.work.type === 'GAME')
  const filter = computed({
    get: () => (typeof route.query.q === 'string' ? route.query.q : ''),
    set: value => {
      void nav.query({ q: value || null }, 'replace')
    },
  })
  const field = (property: 'NAME' | 'CREDIT' | 'CAST_ROLE' | 'CAPTURABLE') =>
    editor.definitions.value.get('APPEARANCE')?.properties.find(item => item.property === property)
  const clauses = computed(() => [
    ...new Set(
      [
        ...COLUMNS.map(column => column.property),
        ...(game.value ? (['CAPTURABLE'] as const) : []),
      ].flatMap(property => field(property)?.clauses ?? []),
    ),
  ])
  const texts = (id: number, property: 'NAME' | 'CREDIT') =>
    editor
      .property(id, property)
      .values.filter(item => item.state !== 'removed' && item.state !== 'moved_out')
      .map(item => item.value.text ?? item.value.target?.label ?? '')
      .filter(Boolean)
  const names = (id: number) => {
    const own = texts(id, 'NAME')
    const label = editor.entries.value.get(id)?.label
    return own.length ? own : label ? [label] : []
  }
  const rows = computed(() =>
    parts
      .entriesOf('APPEARANCE')
      .filter(item =>
        editor
          .property(item.id, 'WORK')
          .values.some(
            value =>
              value.state !== 'removed' &&
              value.state !== 'moved_out' &&
              value.value.target?.id === props.work.id,
          ),
      )
      .map(item => ({ id: item.id, names: names(item.id) })),
  )
  const groups = computed(() =>
    castGroups(
      rows.value.map(row => castFacts(editor, row.id)),
      game.value,
    ),
  )
  const keyword = computed(() => filter.value.trim())
  const matches = (id: number) =>
    !keyword.value ||
    [...names(id), ...texts(id, 'CREDIT')].some(text => text.includes(keyword.value))
  const shown = computed(() =>
    groups.value
      .map(group => ({ ...group, ids: group.ids.filter(matches) }))
      .filter(group => group.ids.length),
  )
  const cards = useEntryCards(() => rows.value.map(row => row.id), ['APPEARANCE'])
  const imageOf = (id: number) => cards.value.get(id)?.image ?? null
  const twinsOf = (id: number) => {
    const names = rows.value.find(row => row.id === id)?.names ?? []
    return rows.value
      .filter(other => other.id !== id && other.names.some(name => names.includes(name)))
      .map(other => other.id)
  }

  function reorder(key: CastGroup, ids: number[]) {
    placeCast(
      editor,
      groups.value.flatMap(group => (group.key === key ? ids : group.ids)),
    )
  }

  const flashing = ref(new Set<number>())
  const placed = computed(
    () => new Map(groups.value.flatMap(group => group.ids.map(id => [id, group.key] as const))),
  )
  watch(placed, (next, prev) => {
    for (const [id, key] of next) {
      if (!prev.has(id) || prev.get(id) === key) continue
      flashing.value = new Set([...flashing.value, id])
      void nextTick(() =>
        document
          .querySelector(`[data-cast="${id}"]`)
          ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      )
      setTimeout(() => {
        const rest = new Set(flashing.value)
        rest.delete(id)
        flashing.value = rest
      }, 1200)
    }
  })
</script>

<template>
  <Stack gap="md">
    <Affix class="z-10">
      <Inline gap="md" align="center" class="bg-canvas py-2">
        <Heading :level="2" size="xs" class="shrink-0">
          {{ t('wiki.work.castCount', { count: rows.length }) }}
        </Heading>
        <WikiFieldRule v-if="clauses.length" :label="t('wiki.part.cast')" :clauses="clauses" />
        <SearchInput
          v-model="filter"
          :aria-label="t('wiki.work.filter')"
          :placeholder="t('wiki.work.filterPlaceholder')"
          class="min-w-0 flex-1 @max-md:order-last @max-md:basis-full"
        />
        <Button
          size="sm"
          variant="outline"
          tone="neutral"
          class="shrink-0 @max-md:ml-auto"
          @click="side.choose({ kind: 'cast' })"
        >
          <template #icon><Plus /></template>
          {{ t('wiki.compose.addCast') }}
        </Button>
      </Inline>
    </Affix>
    <Text v-if="filter && !shown.length" size="sm" tone="muted">
      {{ t('wiki.work.noMatch') }}
    </Text>
    <template v-else>
      <Card v-if="shown.length" :padded="false" class="px-1 pb-1">
        <WikiWorkCastGroup
          v-for="group in shown"
          :key="group.key"
          :title="group.title"
          :ids="group.ids"
          :sortable="!keyword"
          :game="game"
          :flashing="flashing"
          :twins-of="twinsOf"
          :image-of="imageOf"
          @reorder="ids => reorder(group.key, ids)"
        />
      </Card>
    </template>
  </Stack>
</template>

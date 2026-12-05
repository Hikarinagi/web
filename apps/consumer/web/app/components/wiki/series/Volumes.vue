<script setup lang="ts">
  import { Button, Empty, Inline, Stack, Text } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import type { EditableEntry, EntryStatement, ValueDraft } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiSeriesVolumes' })

  const props = defineProps<{ series: EditableEntry; volume: number | null; book: number | null }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const nav = usePageNav()
  const { t } = useLocaleText()
  const parts = composer(editor)
  const base = computed(() => `/entries/${props.series.id}/edit/volumes`)
  const rank = (id: number) => parts.first(id, 'ORDER')?.number ?? Number.POSITIVE_INFINITY
  const volumes = computed(() =>
    parts.entriesOf('VOLUME').sort((a, b) => rank(a.id) - rank(b.id) || a.id - b.id),
  )
  const current = computed(
    () => volumes.value.find(item => item.id === props.volume) ?? volumes.value[0] ?? null,
  )
  const sets = computed(() =>
    parts
      .entriesOf('VOLUME_SET')
      .filter(entry => parts.first(entry.id, 'SERIES')?.target?.id === props.series.id)
      .map(entry => ({
        id: entry.id,
        title: parts.first(entry.id, 'TITLE')?.text || t('wiki.set.untitled'),
      })),
  )
  const setOf = (volume: number) => parts.first(volume, 'VOLUME_SET')?.target?.id ?? null
  const groups = computed(() => {
    const known = new Set(sets.value.map(set => set.id))
    const rest = volumes.value.filter(item => !known.has(setOf(item.id) ?? 0))
    return [
      ...sets.value.map(set => ({
        key: set.id,
        title: set.title,
        volumes: volumes.value.filter(item => setOf(item.id) === set.id).map(item => item.id),
      })),
      { key: 0, title: t('wiki.set.unassigned'), volumes: rest.map(item => item.id) },
    ].filter(group => group.volumes.length)
  })

  function addVolume() {
    const chosen = current.value ? setOf(current.value.id) : null
    const set =
      sets.value.find(item => item.id === chosen) ??
      (sets.value.length === 1 ? sets.value[0] : null)
    const fields: [EntryStatement['property'], Partial<ValueDraft>][] = [
      ['SERIES', { target: { id: props.series.id, type: 'SERIES', label: props.series.label } }],
    ]
    if (set)
      fields.push(['VOLUME_SET', { target: { id: set.id, type: 'VOLUME_SET', label: set.title } }])
    fields.push(['TITLE', {}])
    const id = parts.create('VOLUME', fields)
    void nav.push({ path: `${base.value}/${id}`, query: route.query })
  }
</script>

<template>
  <Stack gap="lg">
    <Stack gap="sm">
      <Inline gap="sm" align="center" justify="between">
        <Text size="sm" tone="muted">
          {{ t('common.volume.count', { count: volumes.length }) }}
        </Text>
        <Button size="sm" variant="outline" tone="neutral" @click="addVolume">
          <template #icon><Plus /></template>
          {{ t('wiki.series.addVolume') }}
        </Button>
      </Inline>
      <template v-if="groups.length > 1">
        <Stack v-for="group in groups" :key="group.key" gap="xs">
          <Text size="sm" weight="medium" lang="ja">{{ group.title }}</Text>
          <WikiSeriesCovers :volumes="group.volumes" :current="current?.id ?? null" :base="base" />
        </Stack>
      </template>
      <WikiSeriesCovers
        v-else-if="volumes.length"
        :volumes="volumes.map(item => item.id)"
        :current="current?.id ?? null"
        :base="base"
      />
    </Stack>
    <WikiSeriesVolume
      v-if="current"
      :key="current.id"
      :series="series"
      :volume="current"
      :book="book"
    />
    <Empty v-else :title="t('wiki.series.noVolumes')" />
  </Stack>
</template>

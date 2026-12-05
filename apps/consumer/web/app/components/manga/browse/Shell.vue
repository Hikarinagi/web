<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import type { MangasBrowsePageData } from '~~/server/api/pages/mangas/browse.get'
  import {
    MANGA_SORT_OPTIONS,
    MANGA_STATUS_FILTERS,
    sortValue,
    type MangaBrowseState,
  } from '~/features/manga/explore'
  import { publicationStatusLabel } from '~/features/entry/status'
  import { BROWSE_FILTER_KEY, useBrowseFilter } from '~/features/manga/useBrowseFilter'
  import { BROWSE_FILTER_RECALL_KEY } from '~/features/browse/filter'
  import { tagIdsOf } from '~/features/browse/tag-groups'
  import { rangeText } from '~/features/browse/labels'
  import { yearRanges } from '~/features/browse/years'
  import { topVotedMedia } from '~/utils/media/image'

  defineOptions({ name: 'MangaBrowseShell' })
  const props = defineProps<{
    data: MangasBrowsePageData
    pending?: boolean
    state: MangaBrowseState
  }>()
  const emit = defineEmits<{ update: [value: Partial<MangaBrowseState>] }>()
  const { t } = useLocaleText()
  const sorts = computed(() =>
    MANGA_SORT_OPTIONS.map(option => ({ ...option, label: t(option.label) })),
  )

  const filter = useBrowseFilter(
    () => props.state,
    next => emit('update', next),
    () => props.data.genres,
  )
  const { chips, more } = filter
  watch(
    () => props.data.selected_filter_labels,
    labels => {
      filter.remember('tag', labels.tags)
      if (labels.magazine) filter.remember('magazine', [labels.magazine])
    },
    { immediate: true },
  )
  provide(BROWSE_FILTER_KEY, filter)
  provide(BROWSE_FILTER_RECALL_KEY, filter)

  const tagsOpen = ref(false)
  const yearOpen = ref(false)
  const statusOpen = ref(false)
  const tagCount = computed(
    () => tagIdsOf(props.state.tag_groups).length + (props.state.tag ? 1 : 0),
  )
  const spans = computed(() => yearRanges(props.state.years))
  const yearLabel = computed(() => {
    const [only, ...rest] = spans.value
    return only && !rest.length ? rangeText(only) : t('common.browse.startYear')
  })
  const statusOptions = MANGA_STATUS_FILTERS.map(value => ({
    value,
    label: publicationStatusLabel(value) ?? value,
  }))
  const status = computed({
    get: () => (props.state.publication_status ? [props.state.publication_status] : []),
    set: values =>
      emit('update', {
        publication_status: values[0] as MangaBrowseState['publication_status'],
      }),
  })

  function sort(value: string) {
    const option = MANGA_SORT_OPTIONS.find(item => item.value === value)
    if (option) emit('update', { sort_field: option.sort_field, sort_order: option.sort_order })
  }
</script>

<template>
  <BrowsePageShell
    :title="t('common.mangaBrowse')"
    kind="manga"
    :items="data.list.items"
    :meta="data.list.meta"
    :pending="pending"
    :chips="chips"
    :sorts="sorts"
    :sort="sortValue(state)"
    :more-count="more"
    ratio="2/3"
    @sort="sort"
    @clear="filter.clear()"
    @clear-more="filter.clearMore()"
  >
    <template #filters>
      <BrowseFilterPopover
        v-model:open="tagsOpen"
        :label="t('common.tags')"
        :count="tagCount"
        :count-label="t('common.browse.tagsPicked', { count: tagCount })"
      >
        <BrowseTagPicker
          class="w-80"
          :groups="state.tag_groups"
          @update="tag_groups => emit('update', { tag_groups })"
        />
      </BrowseFilterPopover>
      <BrowseFilterPopover
        v-model:open="statusOpen"
        :label="t('manga.browse.status')"
        :count="status.length"
        :count-label="t('common.browse.picked', { count: status.length })"
      >
        <BrowseChoices v-model="status" single :options="statusOptions" class="w-64" />
      </BrowseFilterPopover>
      <BrowseFilterPopover
        v-model:open="yearOpen"
        :label="yearLabel"
        :count="spans.length > 1 ? spans.length : 0"
        :count-label="t('common.browse.yearsPicked', { count: spans.length })"
      >
        <BrowseYearPicker
          :histogram="data.histogram.buckets"
          :years="state.years"
          @apply="
            years => {
              emit('update', { years })
              yearOpen = false
            }
          "
        />
      </BrowseFilterPopover>
    </template>

    <template #more>
      <MangaBrowseMore
        :state="state"
        :genres="data.genres"
        @update="next => emit('update', next)"
      />
    </template>

    <template #sheet>
      <Stack gap="lg">
        <Stack gap="sm">
          <Text size="sm" weight="medium">{{ t('common.tags') }}</Text>
          <BrowseTagPicker
            :limit="8"
            :groups="state.tag_groups"
            @update="tag_groups => emit('update', { tag_groups })"
          />
        </Stack>
        <Stack gap="sm">
          <Text size="sm" weight="medium">{{ t('manga.browse.status') }}</Text>
          <BrowseChoices v-model="status" single :options="statusOptions" />
        </Stack>
        <Stack gap="sm">
          <Text size="sm" weight="medium">{{ t('common.browse.startYear') }}</Text>
          <BrowseYearPicker
            instant
            :histogram="data.histogram.buckets"
            :years="state.years"
            @apply="years => emit('update', { years })"
          />
        </Stack>
        <MangaBrowseMore
          :state="state"
          :genres="data.genres"
          @update="next => emit('update', next)"
        />
      </Stack>
    </template>

    <template #row="{ item }">
      <MangaBrowseRow :item="item" />
    </template>
    <template #tile="{ item }">
      <BrowseTile
        :to="`/mangas/${item.id}`"
        :title="item.name_cn || item.name"
        :translated="!!item.name_cn"
        :sub="item.author?.name"
        :cover="topVotedMedia(item.covers)"
        ratio="2/3"
      />
    </template>
  </BrowsePageShell>
</template>

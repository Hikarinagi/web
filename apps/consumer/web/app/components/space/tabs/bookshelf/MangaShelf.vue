<script setup lang="ts">
  import { Inline, SearchInput, SegmentedControl, Stack } from '@hina-ui/vue'
  import { Library } from '@lucide/vue'
  import {
    BOOKSHELF_STATUS_FILTERS,
    SPACE_BOOKSHELF_PAGE_SIZE,
    type BookshelfStatusFilterKey,
    type SpaceMangaReadingStats,
    type SpaceMangaShelfPage,
  } from '~/features/space/space'
  import { usePagedList } from '~/features/space/usePagedList'

  defineOptions({ name: 'SpaceTabsBookshelfMangaShelf' })

  const props = defineProps<{
    bookshelf: { list: SpaceMangaShelfPage; stats: SpaceMangaReadingStats }
  }>()

  const { t } = useLocaleText()
  const filter = ref<BookshelfStatusFilterKey>('all')
  const search = ref('')

  const { list, pending, loadPage } = usePagedList(props.bookshelf.list, page =>
    hikariRequest('/api/v3/reader/me/manga/reading', {
      query: {
        page,
        page_size: SPACE_BOOKSHELF_PAGE_SIZE,
        ...(filter.value === 'all' ? {} : { status: filter.value }),
        ...(search.value.trim() ? { search: search.value.trim() } : {}),
      },
    }),
  )

  const stats = ref(props.bookshelf.stats)
  const statCells = computed(() => [
    {
      value: String(stats.value.reading_count),
      unit: t('space.bookshelf.stats.works'),
      label: t('space.bookshelf.stats.reading'),
    },
    {
      value: String(stats.value.chapters_read),
      unit: t('space.bookshelf.stats.chapters'),
      label: t('space.bookshelf.stats.read'),
    },
    {
      value: String(stats.value.finished_count),
      unit: t('space.bookshelf.stats.works'),
      label: t('space.bookshelf.stats.finished'),
    },
  ])

  async function onRemoved() {
    const { items, meta } = list.value
    void loadPage(items.length > 1 ? meta.page : Math.max(1, meta.page - 1))
    stats.value = await hikariRequest('/api/v3/reader/me/manga/stats')
  }

  const hasQuery = computed(() => filter.value !== 'all' || search.value.trim().length > 0)

  const FILTER_OPTIONS = BOOKSHELF_STATUS_FILTERS.map(f => ({ value: f.key, label: t(f.label) }))

  function selectFilter(value: string | number | undefined) {
    const next = BOOKSHELF_STATUS_FILTERS.find(f => f.key === value)?.key
    if (next) filter.value = next
  }

  watch(filter, () => loadPage(1))
  const debouncedSearch = useDebounceFn(() => loadPage(1), 300)
  watch(search, () => debouncedSearch())
</script>

<template>
  <Stack gap="lg">
    <SpaceTabsBookshelfStatsRow :cells="statCells" />

    <Inline gap="sm" justify="between" class="sm:flex-nowrap">
      <SegmentedControl
        :model-value="filter"
        :options="FILTER_OPTIONS"
        size="sm"
        :aria-label="t('space.bookshelf.status.label')"
        @update:model-value="selectFilter"
      />
      <SearchInput
        v-model="search"
        :placeholder="t('space.bookshelf.searchTitle')"
        size="sm"
        class="w-full sm:w-56"
        :aria-label="t('space.bookshelf.searchTitle')"
      />
    </Inline>

    <Stack v-if="list.items.length" gap="none" class="relative">
      <SpaceTabsBookshelfMangaCard
        v-for="item in list.items"
        :key="item.manga_id"
        :item="item"
        @removed="onRemoved"
      />
      <LoadingOverlay :visible="pending" />
    </Stack>
    <SpaceEmptyState
      v-else
      :icon="Library"
      :text="hasQuery ? t('space.bookshelf.empty.noManga') : t('space.bookshelf.empty.title')"
      :description="hasQuery ? undefined : t('space.bookshelf.empty.manga')"
    />

    <Paginator
      v-if="list.meta.total_items > list.meta.page_size"
      :meta="list.meta"
      :loading="pending"
      route="replace"
      @change="loadPage"
    />
  </Stack>
</template>

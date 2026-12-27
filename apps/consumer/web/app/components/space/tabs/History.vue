<script setup lang="ts">
  import {
    Button,
    Empty,
    Heading,
    Inline,
    SearchInput,
    SegmentedControl,
    Stack,
  } from '@hina-ui/vue'
  import { ArrowLeft, History } from '@lucide/vue'
  import { groupByTime } from '~/features/shelf/history'
  import { listHistory } from '~/features/shelf/requests'
  import { shelfWork } from '~/features/shelf/work'
  import {
    BOOKSHELF_SHELVES,
    readingTimeHours,
    SPACE_HISTORY_PAGE_SIZE,
    type SpaceBookshelfPage,
    type SpaceHistoryTabData,
    type SpaceMangaShelfPage,
  } from '~/features/space/space'
  import { usePagedList } from '~/features/space/usePagedList'

  defineOptions({ name: 'SpaceTabsHistory' })
  const props = defineProps<{ history: SpaceHistoryTabData }>()

  const { t } = useLocaleText()
  const route = useRoute()
  const router = useRouter()
  const search = ref('')
  const { shelf, stats } = props.history
  const shelves = BOOKSHELF_SHELVES.map(item => ({ value: item.key, label: t(item.label) }))

  const { list, pending, loadPage } = usePagedList<SpaceBookshelfPage | SpaceMangaShelfPage>(
    props.history.list,
    page =>
      listHistory(shelf, {
        page,
        page_size: SPACE_HISTORY_PAGE_SIZE,
        ...(search.value.trim() ? { search: search.value.trim() } : {}),
      }),
  )
  const groups = computed(() =>
    groupByTime(
      list.value.items.map(item => shelfWork(item, t)),
      new Date(),
      t,
    ),
  )
  const cells = stats
    ? [
        {
          value: readingTimeHours(stats.total_read_time),
          unit: t('common.hourUnit'),
          label: t('space.bookshelf.stats.totalTime'),
        },
        {
          value: readingTimeHours(stats.week_read_time),
          unit: t('common.hourUnit'),
          label: t('space.bookshelf.stats.weekTime'),
        },
        {
          value: String(stats.streak_days),
          unit: t('space.bookshelf.stats.days'),
          label: t('space.bookshelf.stats.streak'),
        },
      ]
    : []

  function open(query: Record<string, string | undefined>) {
    void router.replace({ query: { ...route.query, page: undefined, ...query } })
  }
  const selectShelf = (value: string | number | undefined) =>
    value && value !== shelf && open({ shelf: String(value) })

  const reload = useDebounceFn(() => loadPage(1), 300)
  watch(search, () => reload())
</script>

<template>
  <Stack gap="lg">
    <Inline gap="xs" align="center" :wrap="false">
      <Button variant="ghost" tone="neutral" size="sm" @click="open({ tab: 'bookshelf', shelf })">
        <template #icon><ArrowLeft /></template>
        {{ t('common.shelf') }}
      </Button>
      <Heading :level="2" size="lg">{{ t('space.bookshelf.history') }}</Heading>
    </Inline>
    <Inline gap="sm" justify="between">
      <SegmentedControl
        :model-value="shelf"
        :options="shelves"
        size="sm"
        :aria-label="t('space.bookshelf.shelf')"
        @update:model-value="selectShelf"
      />
      <SearchInput
        v-model="search"
        :placeholder="t('space.bookshelf.searchTitle')"
        size="sm"
        class="w-full sm:w-56"
        :aria-label="t('space.bookshelf.searchTitle')"
      />
    </Inline>
    <SpaceTabsBookshelfStatsRow v-if="cells.length" :cells="cells" />

    <Stack v-if="groups.length" gap="lg" class="relative">
      <Stack v-for="group in groups" :key="group.label" gap="none">
        <Heading :level="3" size="sm" class="text-muted">{{ group.label }}</Heading>
        <SpaceTabsBookshelfHistoryRow
          v-for="entry in group.entries"
          :key="entry.work.id"
          :work="entry.work"
          :time="entry.time"
          @changed="loadPage(list.meta.page)"
        />
      </Stack>
      <LoadingOverlay :visible="pending" />
    </Stack>
    <SpaceEmptyState
      v-else-if="search.trim()"
      :icon="History"
      :text="t(`space.bookshelf.empty.${shelf === 'manga' ? 'noManga' : 'noBook'}`)"
    />
    <Empty
      v-else
      :title="t('space.bookshelf.empty.history')"
      :description="t('space.bookshelf.empty.historyHint')"
      size="sm"
      class="min-h-32 py-10"
    >
      <template #icon><History class="size-6 text-muted" /></template>
    </Empty>

    <Paginator
      v-if="list.meta.total_items > list.meta.page_size"
      :meta="list.meta"
      :loading="pending"
      route="replace"
      @change="loadPage"
    />
  </Stack>
</template>

<script setup lang="ts">
  import { Button, Empty, Grid, Stack } from '@hina-ui/vue'
  import { Library } from '@lucide/vue'
  import { listShelf } from '~/features/shelf/requests'
  import { shelfWork } from '~/features/shelf/work'
  import {
    SPACE_BOOKSHELF_PAGE_SIZE,
    type SpaceBookshelfPage,
    type SpaceBookshelfTabData,
    type SpaceMangaShelfPage,
  } from '~/features/space/space'
  import { usePagedList } from '~/features/space/usePagedList'

  defineOptions({ name: 'SpaceTabsBookshelfShelf' })
  const props = defineProps<{ bookshelf: SpaceBookshelfTabData; search: string }>()
  const emit = defineEmits<{ changed: []; history: [] }>()

  const { t } = useLocaleText()
  const { view, shelf } = props.bookshelf

  const { list, pending, loadPage } = usePagedList<SpaceBookshelfPage | SpaceMangaShelfPage>(
    props.bookshelf.list,
    page =>
      listShelf(shelf, view, {
        page,
        page_size: SPACE_BOOKSHELF_PAGE_SIZE,
        ...(props.search.trim() ? { search: props.search.trim() } : {}),
      }),
  )
  const works = computed(() => list.value.items.map(item => shelfWork(item, t)))

  function onChanged() {
    const { items, meta } = list.value
    void loadPage(items.length > 1 ? meta.page : Math.max(1, meta.page - 1))
    emit('changed')
  }

  const reload = useDebounceFn(() => loadPage(1), 300)
  watch(
    () => props.search,
    () => reload(),
  )
  defineExpose({ reload: () => loadPage(1) })
</script>

<template>
  <Stack gap="lg">
    <Stack v-if="works.length" gap="none" class="relative">
      <Grid class="grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
        <SpaceTabsBookshelfTile
          v-for="work in works"
          :key="work.id"
          :work="work"
          @changed="onChanged"
        />
      </Grid>
      <LoadingOverlay :visible="pending" />
    </Stack>
    <SpaceEmptyState
      v-else-if="search.trim()"
      :icon="Library"
      :text="t(`space.bookshelf.empty.${shelf === 'manga' ? 'noManga' : 'noBook'}`)"
    />
    <Empty
      v-else
      :title="t(`space.bookshelf.empty.${view === 'plan' ? 'plan' : 'going'}`)"
      :description="t('space.bookshelf.empty.shelfHint')"
      size="sm"
      class="min-h-32 py-10"
    >
      <template #icon><Library class="size-6 text-muted" /></template>
      <template #actions>
        <Button variant="outline" tone="neutral" size="sm" @click="$emit('history')">
          {{ t('space.bookshelf.viewHistory') }}
        </Button>
      </template>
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

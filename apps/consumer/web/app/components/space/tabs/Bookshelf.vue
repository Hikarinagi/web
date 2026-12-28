<script setup lang="ts">
  import { Button, Inline, SearchInput, SegmentedControl, Stack } from '@hina-ui/vue'
  import { ChevronRight, History } from '@lucide/vue'
  import { shelfWork } from '~/features/shelf/work'
  import {
    BOOKSHELF_SHELVES,
    BOOKSHELF_VIEWS,
    type SpaceBookshelfTabData,
  } from '~/features/space/space'

  defineOptions({ name: 'SpaceTabsBookshelf' })
  const props = defineProps<{ userId: number; bookshelf: SpaceBookshelfTabData }>()

  const route = useRoute()
  const router = useRouter()
  const { t } = useLocaleText()
  const search = ref('')
  const counts = ref(props.bookshelf.counts)
  const loose = ref(props.bookshelf.loose.map(item => shelfWork(item, t)))
  const shelfRef = useTemplateRef<{ reload: () => void }>('shelfRef')
  watch(
    () => props.bookshelf,
    next => {
      counts.value = next.counts
      loose.value = next.loose.map(item => shelfWork(item, t))
    },
  )

  const shelves = BOOKSHELF_SHELVES.map(item => ({ value: item.key, label: t(item.label) }))
  const views = computed(() =>
    BOOKSHELF_VIEWS.map(view => ({
      value: view.key,
      label: `${t(view.label[props.bookshelf.shelf])} ${counts.value[view.key]}`,
    })),
  )

  function open(query: Record<string, string | undefined>) {
    void router.replace({ query: { ...route.query, page: undefined, ...query } })
  }
  const selectShelf = (value: string | number | undefined) =>
    value && value !== props.bookshelf.shelf && open({ shelf: String(value) })
  const selectView = (value: string | number | undefined) =>
    value &&
    value !== props.bookshelf.view &&
    open({ shelf: props.bookshelf.shelf, view: String(value) })
  const showHistory = () =>
    void router.push({ query: { tab: 'history', shelf: props.bookshelf.shelf } })

  async function recount() {
    counts.value =
      props.bookshelf.shelf === 'manga'
        ? await hikariRequest('/api/v3/reader/me/manga/shelf/counts')
        : await hikariRequest('/api/v3/reader/me/shelf/counts')
  }
  function onAdded(id: number) {
    loose.value = loose.value.filter(work => work.id !== id)
    shelfRef.value?.reload()
    void recount()
  }
</script>

<template>
  <Stack gap="lg">
    <Inline gap="sm" justify="between" align="center">
      <Inline gap="sm" align="center">
        <SegmentedControl
          :model-value="bookshelf.shelf"
          :options="shelves"
          size="sm"
          :aria-label="t('space.bookshelf.shelf')"
          @update:model-value="selectShelf"
        />
        <SegmentedControl
          :model-value="bookshelf.view"
          :options="views"
          size="sm"
          :aria-label="t('space.bookshelf.view')"
          @update:model-value="selectView"
        />
      </Inline>
      <Inline gap="sm" align="center" :wrap="false" class="max-sm:w-full">
        <SearchInput
          v-model="search"
          :placeholder="t('space.bookshelf.searchTitle')"
          size="sm"
          class="w-full sm:w-56"
          :aria-label="t('space.bookshelf.searchTitle')"
        />
        <Button variant="ghost" tone="neutral" size="sm" class="shrink-0" @click="showHistory">
          <template #icon><History /></template>
          {{ t('space.bookshelf.history') }}
          <template #trailing><ChevronRight /></template>
        </Button>
      </Inline>
    </Inline>

    <SpaceTabsBookshelfLoose
      v-if="loose.length && bookshelf.view === 'going'"
      :works="loose"
      @changed="onAdded"
    />
    <SpaceTabsBookshelfShelf
      :key="`${bookshelf.shelf}:${bookshelf.view}`"
      ref="shelfRef"
      :bookshelf="bookshelf"
      :search="search"
      @changed="recount"
      @history="showHistory"
    />
  </Stack>
</template>

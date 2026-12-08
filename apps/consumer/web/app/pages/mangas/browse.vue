<script setup lang="ts">
  import type { MangasBrowsePageData } from '~~/server/api/pages/mangas/browse.get'
  import {
    browseBff,
    browseRoute,
    readBrowseQuery,
    type MangaBrowseState,
  } from '~/features/manga/explore'

  defineOptions({ name: 'MangasBrowsePage' })
  definePageMeta({ container: 'full', scrollToTop: true, middleware: 'browse-search' })

  const route = useRoute()
  const router = useRouter()
  const state = computed(() => readBrowseQuery(route.query))
  const request = computed(() => browseBff(state.value))
  const { data, pending } = await useHikariApiData<MangasBrowsePageData>(request, {
    fatal: true,
    watch: [request],
  })
  await redirectIfMerged(data)
  watch(data, () => redirectIfMerged(data))

  function update(next: Partial<MangaBrowseState>) {
    void router.push(browseRoute({ ...state.value, ...next, page: next.page ?? 1 }))
  }

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('common.mangaBrowse'),
    headerTitle: t('layout.nav.manga'),
    description: t('mangas.browse.description'),
  })
</script>

<template>
  <MangaBrowseShell
    v-if="data?.list"
    :data="data"
    :pending="pending"
    :state="state"
    @update="update"
  />
</template>

<script setup lang="ts">
  import type { LightNovelsBrowsePageData } from '~~/server/api/pages/light-novels/browse.get'
  import {
    browseBff,
    browseRoute,
    readBrowseQuery,
    type LightNovelBrowseState,
  } from '~/features/light-novel/explore'

  defineOptions({ name: 'LightNovelsBrowsePage' })
  definePageMeta({ container: 'full', scrollToTop: true, middleware: 'browse-search' })

  const route = useRoute()
  const router = useRouter()
  const state = computed(() => readBrowseQuery(route.query))
  const request = computed(() => browseBff(state.value))
  const { data, pending } = await useHikariApiData<LightNovelsBrowsePageData>(request, {
    fatal: true,
    watch: [request],
  })
  await redirectIfMerged(data)
  watch(data, () => redirectIfMerged(data))

  function update(next: Partial<LightNovelBrowseState>) {
    void router.push(browseRoute({ ...state.value, ...next, page: next.page ?? 1 }))
  }

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('common.lightNovelBrowse'),
    headerTitle: t('code.workType.LIGHT_NOVEL'),
    description: t('lightNovels.browse.description'),
  })
</script>

<template>
  <LightNovelBrowseShell
    v-if="data?.list"
    :data="data"
    :pending="pending"
    :state="state"
    @update="update"
  />
</template>

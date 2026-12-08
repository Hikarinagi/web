<script setup lang="ts">
  import type { GalgamesBrowsePageData } from '~~/server/api/pages/galgames/browse.get'
  import {
    browseBff,
    browseRoute,
    readBrowseQuery,
    type GalgameBrowseState,
  } from '~/features/galgame/explore'

  defineOptions({ name: 'GalgamesBrowsePage' })
  definePageMeta({ container: 'full', scrollToTop: true, middleware: 'browse-search' })

  const route = useRoute()
  const router = useRouter()
  const state = computed(() => readBrowseQuery(route.query))
  const request = computed(() => browseBff(state.value))
  const { data, pending } = await useHikariApiData<GalgamesBrowsePageData>(request, {
    fatal: true,
    watch: [request],
  })
  await redirectIfMerged(data)
  watch(data, () => redirectIfMerged(data))

  function update(next: Partial<GalgameBrowseState>) {
    void router.push(browseRoute({ ...state.value, ...next, page: next.page ?? 1 }))
  }

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('galgame.browse.title'),
    headerTitle: 'Galgame',
    description: t('galgames.browse.description'),
  })
</script>

<template>
  <GalgameBrowseShell
    v-if="data?.list"
    :data="data"
    :pending="pending"
    :state="state"
    @update="update"
  />
</template>

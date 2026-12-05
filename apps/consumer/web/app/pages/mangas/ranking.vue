<script setup lang="ts">
  import type { MangasRankingPageData } from '~~/server/api/pages/mangas/ranking.get'
  import {
    rankingBff,
    rankingRoute,
    readRankingQuery,
    type RankingPeriod,
  } from '~/features/ranking/ranking'

  defineOptions({ name: 'MangasRankingPage' })
  definePageMeta({ container: 'full', scrollToTop: true })

  const route = useRoute()
  const router = useRouter()
  const request = computed(() => rankingBff('mangas', readRankingQuery(route.query)))
  const { data, pending } = await useHikariApiData<MangasRankingPageData>(request, {
    fatal: true,
    watch: [request],
  })

  function update(period: RankingPeriod) {
    void router.push(rankingRoute('mangas', period))
  }

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('mangas.ranking.title'),
    headerTitle: t('layout.nav.manga'),
    description: t('mangas.ranking.description'),
  })
</script>

<template>
  <MangaRankingPage v-if="data" :ranking="data.ranking" :pending="pending" @update="update" />
</template>

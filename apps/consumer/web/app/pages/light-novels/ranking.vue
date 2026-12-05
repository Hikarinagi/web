<script setup lang="ts">
  import type { LightNovelsRankingPageData } from '~~/server/api/pages/light-novels/ranking.get'
  import {
    rankingBff,
    rankingRoute,
    readRankingQuery,
    type RankingPeriod,
  } from '~/features/ranking/ranking'

  defineOptions({ name: 'LightNovelsRankingPage' })
  definePageMeta({ container: 'full', scrollToTop: true })

  const route = useRoute()
  const router = useRouter()
  const request = computed(() => rankingBff('light-novels', readRankingQuery(route.query)))
  const { data, pending } = await useHikariApiData<LightNovelsRankingPageData>(request, {
    fatal: true,
    watch: [request],
  })

  function update(period: RankingPeriod) {
    void router.push(rankingRoute('light-novels', period))
  }

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('lightNovels.ranking.title'),
    headerTitle: t('code.workType.LIGHT_NOVEL'),
    description: t('lightNovels.ranking.description'),
  })
</script>

<template>
  <LightNovelRankingPage v-if="data" :ranking="data.ranking" :pending="pending" @update="update" />
</template>

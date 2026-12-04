<script setup lang="ts">
  import type { MangaVolumeComparisonPageData } from '~~/server/api/pages/manga-volumes/[id]/revisions/compare.get'

  definePageMeta({
    container: 'full',
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const volumeId = Number(route.params.id)

  const { data } = await useHikariApiData<MangaVolumeComparisonPageData>(
    () =>
      `/api/pages/manga-volumes/${volumeId}/revisions/compare?from=${route.query.from}&to=${route.query.to}`,
    { fatal: true },
  )
  await redirectIfMerged(data)

  useHikariSeoMeta({
    title: () =>
      data.value
        ? [data.value.title, t('wiki.history.compareTitle')]
        : t('wiki.history.compareTitle'),
  })
</script>

<template>
  <EntryHistoryComparison
    v-if="data"
    resource="manga-volume"
    :resource-id="volumeId"
    :title="data.title"
    :comparison="data.comparison"
  />
</template>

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

  const title = computed(() => {
    if (!data.value) return ''
    if (data.value.title) return data.value.title
    return data.value.volume_number
      ? t('common.volumeNumber', { number: data.value.volume_number })
      : t('mangaVolumes.revisions.untitled', { id: volumeId })
  })

  useHikariSeoMeta({
    title: () =>
      data.value ? [title.value, t('wiki.history.compareTitle')] : t('wiki.history.compareTitle'),
    noindex: true,
  })
</script>

<template>
  <EntryHistoryComparison
    v-if="data"
    resource="manga-volume"
    :resource-id="volumeId"
    :title="title"
    :comparison="data.comparison"
  />
</template>

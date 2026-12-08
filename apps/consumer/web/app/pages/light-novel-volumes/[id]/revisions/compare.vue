<script setup lang="ts">
  import type { LightNovelVolumeComparisonPageData } from '~~/server/api/pages/light-novel-volumes/[id]/revisions/compare.get'

  definePageMeta({
    container: 'full',
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const volumeId = Number(route.params.id)

  const { data } = await useHikariApiData<LightNovelVolumeComparisonPageData>(
    () =>
      `/api/pages/light-novel-volumes/${volumeId}/revisions/compare?from=${route.query.from}&to=${route.query.to}`,
    { fatal: true },
  )
  await redirectIfMerged(data)

  const title = computed(() =>
    data.value
      ? (data.value.title ??
        t('lightNovelVolumes.revisions.untitled', { id: data.value.volume_id }))
      : '',
  )

  useHikariSeoMeta({
    title: () =>
      data.value ? [title.value, t('wiki.history.compareTitle')] : t('wiki.history.compareTitle'),
    noindex: true,
  })
</script>

<template>
  <EntryHistoryComparison
    v-if="data"
    resource="light-novel-volume"
    :resource-id="volumeId"
    :title="title"
    :comparison="data.comparison"
  />
</template>

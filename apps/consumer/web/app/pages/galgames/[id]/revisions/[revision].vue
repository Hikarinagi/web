<script setup lang="ts">
  import type { GalgameSnapshotPageData } from '~~/server/api/pages/galgames/[id]/revisions/[revision].get'

  definePageMeta({
    container: 'full',
    footer: false,
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const galgameId = Number(route.params.id)
  const revision = Number(route.params.revision)

  const { data } = await useHikariApiData<GalgameSnapshotPageData>(
    `/api/pages/galgames/${galgameId}/revisions/${revision}`,
    { fatal: true },
  )
  await redirectIfMerged(data)

  useHikariSeoMeta({
    title: () =>
      data.value
        ? [data.value.display.title, t('wiki.history.snapshotTitle')]
        : t('wiki.history.snapshotTitle'),
    noindex: true,
  })
</script>

<template>
  <GalgameHistorySnapshot v-if="data" :galgame-id="galgameId" :data="data" />
</template>

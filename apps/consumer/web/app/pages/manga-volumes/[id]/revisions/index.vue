<script setup lang="ts">
  import type { HistoryPageData } from '~~/server/api/pages/history/[kind]/[id].get'
  import { useHistoryPage } from '~/features/entry/useHistoryPage'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const volumeId = Number(route.params.id)
  const { t } = useLocaleText()

  const { data, page, pending } = await useHistoryPage<HistoryPageData>('manga-volumes', volumeId)
  await redirectIfMerged(data)

  useHikariSeoMeta({
    title: () =>
      data.value?.title ? [data.value.title, t('wiki.history.title')] : t('wiki.history.title'),
    noindex: true,
  })
</script>

<template>
  <EntryHistoryList
    v-if="data"
    v-model:page="page"
    resource="manga-volume"
    :resource-id="volumeId"
    :data="data"
    :loading="pending"
  />
</template>

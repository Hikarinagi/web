<script setup lang="ts">
  import type { HistoryPageData } from '~~/server/api/pages/history/[kind]/[id].get'
  import { useHistoryPage } from '~/features/entry/useHistoryPage'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const producerId = Number(route.params.id)
  const { t } = useLocaleText()

  const { data, page, pending } = await useHistoryPage<HistoryPageData>('producers', producerId)
  await redirectIfMerged(data)

  useHikariSeoMeta({
    title: () =>
      data.value?.title ? [data.value.title, t('wiki.history.title')] : t('wiki.history.title'),
    type: 'profile',
    noindex: true,
  })
</script>

<template>
  <EntryHistoryList
    v-if="data"
    v-model:page="page"
    resource="producer"
    :resource-id="producerId"
    :data="data"
    :loading="pending"
  />
</template>

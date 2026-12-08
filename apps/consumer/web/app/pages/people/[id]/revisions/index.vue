<script setup lang="ts">
  import type { HistoryPageData } from '~~/server/api/pages/history/[kind]/[id].get'
  import { useHistoryPage } from '~/features/entry/useHistoryPage'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const personId = Number(route.params.id)
  const { t } = useLocaleText()

  const { data, page, pending } = await useHistoryPage<HistoryPageData>('people', personId)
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
    resource="person"
    :resource-id="personId"
    :data="data"
    :loading="pending"
  />
</template>

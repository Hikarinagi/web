<script setup lang="ts">
  import type { HistoryPageData } from '~~/server/api/pages/history/[kind]/[id].get'

  definePageMeta({
    layout: 'creator',
    middleware: ['auth', 'wiki-editor-content-limit'],
    floatingToolbar: false,
    title: 'wiki.history.title',
    fill: true,
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const request = computed(() => {
    const page = Number(route.query.page) > 1 ? `?page=${String(route.query.page)}` : ''
    return `/api/pages/history/entries/${String(route.params.id)}${page}` as `/api/pages/${string}`
  })
  const { data, error, pending, refresh } = useHikariApiData<HistoryPageData>(request)
  useRefreshOnSaved(refresh)
  useCreatorPage({
    loading: () => pending.value && !data.value,
    title: () =>
      data.value
        ? t('wiki.history.of', { title: data.value.title || t('common.untitled') })
        : t('wiki.history.title'),
    crumbs: () =>
      data.value
        ? [
            {
              label: data.value.title || t('common.untitled'),
              to: `/entries/${String(route.params.id)}/edit`,
            },
            { label: t('wiki.history.title') },
          ]
        : undefined,
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WikiHistoryList v-else-if="data?.entry" :data="data" :entry="data.entry" :loading="pending" />
</template>

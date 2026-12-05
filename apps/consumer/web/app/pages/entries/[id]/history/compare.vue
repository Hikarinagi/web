<script setup lang="ts">
  import type { ComparePageData } from '~~/server/api/pages/entries/[id]/history/compare.get'

  definePageMeta({
    layout: 'creator',
    middleware: ['auth', 'wiki-editor-content-limit'],
    floatingToolbar: false,
    title: 'wiki.revision.compareTitle',
    fill: true,
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const request = computed(() => {
    const query = new URLSearchParams({
      from: String(route.query.from ?? ''),
      to: String(route.query.to ?? ''),
    })
    return `/api/pages/entries/${String(route.params.id)}/history/compare?${query.toString()}` as `/api/pages/${string}`
  })
  const { data, error, status, refresh } = useHikariApiData<ComparePageData>(request)
  useCreatorPage({
    loading: () => status.value === 'pending',
    title: () =>
      data.value
        ? t('entries.titled', {
            label: data.value.entry.label || t('common.untitled'),
            title: t('wiki.revision.compareTitle'),
          })
        : undefined,
    crumbs: () =>
      data.value
        ? [
            {
              label: data.value.entry.label || t('common.untitled'),
              to: `/entries/${data.value.entry.id}/edit`,
            },
            { label: t('wiki.history.title'), to: `/entries/${data.value.entry.id}/history` },
            { label: t('wiki.revision.compareTitle') },
          ]
        : undefined,
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WikiHistoryCompare v-else-if="data" :data="data" />
</template>

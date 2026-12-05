<script setup lang="ts">
  import type { NewEntryPageData } from '~~/server/api/pages/create/wiki/new.get'

  definePageMeta({
    layout: 'creator',
    middleware: ['auth', 'wiki-editor-content-limit'],
    floatingToolbar: false,
    title: 'common.newEntry',
    fill: true,
  })

  const { t } = useLocaleText()
  const { data, error, status, refresh } = useHikariApiData<NewEntryPageData>(
    '/api/pages/create/wiki/new',
  )
  useCreatorPage({
    title: t('common.newEntry'),
    crumbs: [{ label: t('common.newEntry') }],
    loading: () => status.value === 'pending',
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WikiNewEntry v-else-if="data" :definitions="data.definitions" />
</template>

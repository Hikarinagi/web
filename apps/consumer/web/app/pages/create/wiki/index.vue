<script setup lang="ts">
  import type { WorkbenchPageData } from '~~/server/api/pages/create/wiki/index.get'

  definePageMeta({
    layout: 'creator',
    middleware: 'auth',
    floatingToolbar: false,
    title: 'common.wikiWorkbench',
    fill: true,
  })

  const { t } = useLocaleText()
  const { data, error, status, refresh } =
    useHikariApiData<WorkbenchPageData>('/api/pages/create/wiki')
  useRefreshOnSaved(refresh)
  useCreatorPage({
    title: t('common.wikiWorkbench'),
    crumbs: [{ label: t('common.wikiWorkbench'), to: '/create/wiki' }],
    loading: () => status.value === 'pending',
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WikiHomeBoard v-else-if="data" :data="data" />
</template>

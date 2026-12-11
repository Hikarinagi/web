<script setup lang="ts">
  import { volumeTitle } from '~/features/workbench/volume'
  import type { WorkbenchProjectPageData } from '~~/server/api/pages/create/projects/[id].get'

  definePageMeta({
    layout: 'creator',
    middleware: 'auth',
    floatingToolbar: false,
    fill: true,
    title: 'common.contribution.novel',
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const requestUrl = computed<`/api/pages/${string}`>(() => {
    const chapter = Number(route.query.chapter)
    const query = Number.isInteger(chapter) && chapter > 0 ? `?chapter=${chapter}` : ''
    return `/api/pages/create/projects/${Number(route.params.id)}${query}`
  })
  const { data, error, pending, refresh } = useHikariApiData<WorkbenchProjectPageData>(requestUrl)
  const title = computed(() => (data.value ? volumeTitle(data.value.project.volume) : undefined))
  useCreatorPage({
    title,
    loading: () => pending.value && !data.value,
    crumbs: () =>
      title.value
        ? [{ label: t('common.contribution.mine'), to: '/create/projects' }, { label: title.value }]
        : undefined,
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WorkbenchEditorFrame v-else-if="data">
    <WorkbenchNovelEditor :data="data" :pending="pending" @refresh="refresh" />
  </WorkbenchEditorFrame>
</template>

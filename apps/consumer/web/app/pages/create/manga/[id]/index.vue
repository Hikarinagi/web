<script setup lang="ts">
  import { projectEpisode, seriesTitle } from '~/features/workbench/manga/series'
  import type { WorkbenchMangaProjectPageData } from '~~/server/api/pages/create/manga/[id].get'

  definePageMeta({
    layout: 'creator',
    middleware: 'auth',
    floatingToolbar: false,
    fill: true,
    title: 'common.contribution.manga',
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const { data, error, pending, refresh } = useHikariApiData<WorkbenchMangaProjectPageData>(
    `/api/pages/create/manga/${Number(route.params.id)}`,
  )
  const title = computed(() =>
    data.value
      ? `${seriesTitle(data.value.project.series)} ${projectEpisode(data.value.project)}`
      : undefined,
  )
  useCreatorPage({
    title,
    loading: () => pending.value && !data.value,
    crumbs: () =>
      title.value
        ? [
            { label: t('common.contribution.mine'), to: '/create/projects?kind=manga' },
            { label: title.value },
          ]
        : undefined,
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WorkbenchEditorFrame v-else-if="data">
    <WorkbenchMangaEditor :data="data" @refresh="refresh" />
  </WorkbenchEditorFrame>
</template>

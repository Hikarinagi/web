<script setup lang="ts">
  import type { MergePickPageData } from '~~/server/api/pages/entries/[id]/merge.get'

  definePageMeta({
    layout: 'creator',
    middleware: ['auth', 'wiki-editor-content-limit'],
    floatingToolbar: false,
    title: 'common.merge',
    fill: true,
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const { data, error, status, refresh } = useHikariApiData<MergePickPageData>(
    `/api/pages/entries/${String(route.params.id)}/merge`,
  )
  useCreatorPage({
    loading: () => status.value === 'pending',
    title: () =>
      data.value
        ? t('entries.merge.into', {
            label: data.value.entry.label || t('common.untitled'),
          })
        : undefined,
    crumbs: () =>
      data.value
        ? [
            {
              label: data.value.entry.label || t('common.untitled'),
              to: `/entries/${data.value.entry.id}/edit`,
            },
            { label: t('common.merge') },
          ]
        : undefined,
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WikiMergePick v-else-if="data" :data="data" />
</template>

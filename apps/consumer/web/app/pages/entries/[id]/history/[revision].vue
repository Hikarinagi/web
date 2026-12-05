<script setup lang="ts">
  import { versionName } from '~/features/wiki/version-name'
  import type { VersionPageData } from '~~/server/api/pages/entries/[id]/history/[revision].get'

  definePageMeta({
    layout: 'creator',
    middleware: ['auth', 'wiki-editor-content-limit'],
    floatingToolbar: false,
    fill: true,
    title: 'entries.revision.title',
  })

  const route = useRoute()
  const { t } = useLocaleText()
  const request = computed(
    () =>
      `/api/pages/entries/${String(route.params.id)}/history/${String(route.params.revision)}` as `/api/pages/${string}`,
  )
  const { data, error, status, refresh } = useHikariApiData<VersionPageData>(request)
  useCreatorPage({
    loading: () => status.value === 'pending',
    title: () =>
      data.value
        ? t('entries.titled', {
            label: data.value.entry.label || t('common.untitled'),
            title: versionName(data.value.version.created_at),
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
            { label: versionName(data.value.version.created_at) },
          ]
        : undefined,
  })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WikiHistoryVersion v-else-if="data" :data="data" @changed="refresh()" />
</template>

<script setup lang="ts">
  import { SimpleGrid, Stack } from '@hina-ui/vue'
  import type { CreatorOverviewPageData } from '~~/server/api/pages/create/overview.get'

  definePageMeta({
    layout: 'creator',
    middleware: 'auth',
    floatingToolbar: false,
    title: 'common.overview',
  })

  const { t } = useLocaleText()
  const { data, error, status, refresh } = useHikariApiData<CreatorOverviewPageData>(
    '/api/pages/create/overview',
  )
  useCreatorPage({ loading: () => status.value === 'pending' })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <Stack v-else-if="data" gap="lg">
    <CreatorOverviewQueues :counts="data.review_counts" />
    <CreatorProjectSection :novels="data.novels" :mangas="data.mangas" />
    <SimpleGrid min="24rem" gap="lg">
      <CreatorOverviewChanges
        :title="t('create.overview.edits')"
        :list="data.edits"
        :empty-text="t('create.overview.editsEmpty')"
      />
      <CreatorOverviewChanges
        :title="t('create.overview.watched')"
        :list="data.watched"
        :empty-text="t('create.overview.watchedEmpty')"
        editor
      />
    </SimpleGrid>
  </Stack>
</template>

<script setup lang="ts">
  import { BookCheck } from '@lucide/vue'
  import { WORKBENCH_PERMISSIONS } from '@hikarinagi/shared'
  import type { WorkbenchReviewPageData } from '~~/server/api/pages/create/project-review.get'

  definePageMeta({
    layout: 'creator',
    floatingToolbar: false,
    title: 'common.contribution.novelReview',
    middleware: ['auth', 'creator-permission'],
    requiredPermission: WORKBENCH_PERMISSIONS.REVIEW_NOVEL,
  })

  const { t } = useLocaleText()
  const page = ref(1)
  const requestUrl = computed<`/api/pages/${string}`>(
    () => `/api/pages/create/project-review?page=${page.value}`,
  )
  const { data, error, pending, refresh } = useHikariApiData<WorkbenchReviewPageData>(requestUrl)
  useCreatorPage({ loading: () => pending.value && !data.value })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WorkbenchProjectTable
    v-else-if="data"
    v-model:page="page"
    purpose="review"
    :title="t('create.review.novel')"
    :icon="BookCheck"
    :list="data.projects"
    :loading="pending"
    :empty-text="t('create.review.empty')"
  />
</template>

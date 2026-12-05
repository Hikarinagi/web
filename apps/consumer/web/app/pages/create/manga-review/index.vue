<script setup lang="ts">
  import { BookImage } from '@lucide/vue'
  import { WORKBENCH_PERMISSIONS } from '@hikarinagi/shared'
  import type { WorkbenchMangaReviewPageData } from '~~/server/api/pages/create/manga-review.get'

  definePageMeta({
    layout: 'creator',
    floatingToolbar: false,
    title: 'common.contribution.mangaReview',
    middleware: ['auth', 'creator-permission'],
    requiredPermission: WORKBENCH_PERMISSIONS.REVIEW_MANGA,
  })

  const { t } = useLocaleText()
  const page = ref(1)
  const requestUrl = computed<`/api/pages/${string}`>(
    () => `/api/pages/create/manga-review?page=${page.value}`,
  )
  const { data, error, pending, refresh } =
    useHikariApiData<WorkbenchMangaReviewPageData>(requestUrl)
  useCreatorPage({ loading: () => pending.value && !data.value })
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <WorkbenchMangaProjectTable
    v-else-if="data"
    v-model:page="page"
    purpose="review"
    :title="t('create.review.manga')"
    :icon="BookImage"
    :list="data.projects"
    :loading="pending"
    :empty-text="t('create.review.empty')"
    @changed="refresh"
  />
</template>

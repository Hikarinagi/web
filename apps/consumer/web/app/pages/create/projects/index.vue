<script setup lang="ts">
  import { Button, Stack } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { FolderKanban, Plus } from '@lucide/vue'
  import type { WorkbenchHomePageData } from '~~/server/api/pages/create/projects.get'

  definePageMeta({
    layout: 'creator',
    middleware: 'auth',
    floatingToolbar: false,
    title: 'common.contribution.mine',
  })

  const { t } = useLocaleText()
  const route = useRoute()
  const page = ref(1)
  const kind = ref<'novel' | 'manga' | 'epub'>(
    route.query.kind === 'manga' || route.query.kind === 'epub' ? route.query.kind : 'novel',
  )
  const requestUrl = computed<`/api/pages/${string}`>(
    () => `/api/pages/create/projects?page=${page.value}&kind=${kind.value}`,
  )
  const { data, error, pending, refresh } = useHikariApiData<WorkbenchHomePageData>(requestUrl)
  useCreatorPage({ loading: () => pending.value && !data.value })

  watch(kind, value => {
    page.value = 1
    void navigateTo({ query: { ...route.query, kind: value } }, { replace: true })
  })

  const EMPTY = t('create.projects.empty')
</script>

<template>
  <CreatorPageError v-if="error && !data" :error="error" @retry="refresh()" />
  <Stack v-else-if="data" gap="none">
    <WorkbenchProjectTable
      v-if="kind === 'novel'"
      v-model:page="page"
      purpose="mine"
      :title="t('common.contribution.mine')"
      :icon="FolderKanban"
      :list="data.projects"
      :loading="pending"
      :empty-text="EMPTY"
    >
      <template #filter><CreatorSubmissionToolbar v-model="kind" /></template>
      <template #actions>
        <Button :as="NuxtLink" to="/create/submit" size="sm">
          <template #icon><Plus /></template>
          {{ t('create.projects.new') }}
        </Button>
      </template>
    </WorkbenchProjectTable>
    <WorkbenchMangaProjectTable
      v-else-if="kind === 'manga'"
      v-model:page="page"
      purpose="mine"
      :title="t('common.contribution.mine')"
      :icon="FolderKanban"
      :list="data.mangaProjects"
      :loading="pending"
      :empty-text="EMPTY"
    >
      <template #filter><CreatorSubmissionToolbar v-model="kind" /></template>
      <template #actions>
        <Button :as="NuxtLink" to="/create/submit" size="sm">
          <template #icon><Plus /></template>
          {{ t('create.projects.new') }}
        </Button>
      </template>
    </WorkbenchMangaProjectTable>
    <CreatorSubmissionEpubTable
      v-else
      v-model:page="page"
      :title="t('common.contribution.mine')"
      :icon="FolderKanban"
      :list="data.epubs"
      :loading="pending"
      :empty-text="EMPTY"
    >
      <template #filter><CreatorSubmissionToolbar v-model="kind" /></template>
      <template #actions>
        <Button :as="NuxtLink" to="/create/submit" size="sm">
          <template #icon><Plus /></template>
          {{ t('create.projects.new') }}
        </Button>
      </template>
    </CreatorSubmissionEpubTable>
  </Stack>
</template>

<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { SPACE_CONTENT_PAGE_SIZE, type SpaceContentPage } from '~/features/space/space'
  import { usePagedList } from '~/features/space/usePagedList'

  defineOptions({ name: 'SpaceTabsArticles' })

  const props = defineProps<{ userId: number; contents: SpaceContentPage }>()
  const { t } = useLocaleText()

  const { list, pending, loadPage } = usePagedList(props.contents, page =>
    hikariRequest('/api/v3/user/{id}/contents', {
      path: { id: props.userId },
      query: { page, page_size: SPACE_CONTENT_PAGE_SIZE, content_type: 'article' },
    }),
  )
</script>

<template>
  <Stack gap="md">
    <Stack gap="none" class="relative">
      <SpaceContentList :items="list.items" :empty-text="t('space.articles.empty')" />
      <LoadingOverlay :visible="pending" />
    </Stack>
    <Paginator
      v-if="list.meta.total_items > list.meta.page_size"
      :meta="list.meta"
      :loading="pending"
      route="replace"
      @change="loadPage"
    />
  </Stack>
</template>

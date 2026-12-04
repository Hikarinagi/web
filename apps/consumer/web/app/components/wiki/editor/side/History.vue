<script setup lang="ts">
  import { Empty, Skeleton, Stack } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { HistoryPageData } from '~~/server/api/pages/history/[kind]/[id].get'

  defineOptions({ name: 'WikiEditorSideHistory' })

  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const { t } = useLocaleText()
  const page = ref(1)
  const { data, pending, refresh } = useHikariApiData<HistoryPageData>(
    () => `/api/pages/history/entries/${editor.root}?page=${page.value}` as const,
    { lazy: true },
  )
  watch(
    () => route.query.saved,
    saved => {
      if (saved) void refresh()
    },
  )
</script>

<template>
  <Stack v-if="!data" gap="sm">
    <Skeleton class="h-16" />
    <Skeleton class="h-16" />
  </Stack>
  <Empty v-else-if="!data.changes.items.length" :title="t('wiki.history.empty')" />
  <Stack v-else gap="none">
    <WikiEditorSideHistoryRow
      v-for="change in data.changes.items"
      :key="change.id"
      :change="change"
    />
    <Paginator
      v-model:page="page"
      :meta="data.changes.meta"
      :loading="pending"
      align="center"
      :scroll-to-top="false"
      class="pt-3"
    />
  </Stack>
</template>

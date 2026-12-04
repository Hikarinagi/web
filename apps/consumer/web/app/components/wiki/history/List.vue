<script setup lang="ts">
  import { Button, Empty, Page, PageBody, Panel, Stack } from '@hina-ui/vue'
  import { ArrowLeft } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { HistoryPageData } from '~~/server/api/pages/history/[kind]/[id].get'

  defineOptions({ name: 'WikiHistoryList' })

  const props = defineProps<{
    data: HistoryPageData
    entry: NonNullable<HistoryPageData['entry']>
    loading: boolean
  }>()
  const { typeName } = useWikiDefinitions()
  const { t } = useLocaleText()
  const nav = usePageNav()
  const picked = ref<number[]>([])
  const revisionOf = (id: number) =>
    props.data.changes.items
      .find(change => change.id === id)
      ?.entries.find(part => part.id === props.entry.id)?.revision ?? null

  function pick(id: number, on: boolean) {
    const rest = picked.value.filter(item => item !== id)
    picked.value = on ? [...rest.slice(-1), id] : rest
  }

  function compare() {
    const [from, to] = picked.value
      .map(revisionOf)
      .filter((value): value is number => value !== null)
      .sort((a, b) => a - b)
    if (from && to)
      void nav.push({
        path: `/entries/${props.entry.id}/history/compare`,
        query: { from: String(from), to: String(to) },
      })
  }
</script>

<template>
  <Page size="lg" class="max-md:py-4">
    <WikiPageHead
      :eyebrow="t('wiki.history.of', { title: typeName(entry.type) })"
      :title="data.title || t('wiki.check.untitled')"
      lang="ja"
    >
      <template #actions>
        <Button
          :as="NuxtLink"
          :to="`/entries/${entry.id}/edit`"
          variant="outline"
          tone="neutral"
          size="sm"
        >
          <template #icon><ArrowLeft /></template>
          {{ t('wiki.history.edit') }}
        </Button>
        <Button size="sm" :disabled="picked.length !== 2" @click="compare">
          {{ t('wiki.history.compare') }}
        </Button>
      </template>
    </WikiPageHead>
    <PageBody>
      <Panel
        :title="t('wiki.history.title')"
        :count="data.changes.meta.total_items"
        :padded="false"
      >
        <Empty v-if="!data.changes.items.length" :title="t('wiki.history.empty')" />
        <Stack v-else gap="none" align="stretch" class="divide-y divide-line">
          <WikiHistoryRow
            v-for="change in data.changes.items"
            :key="change.id"
            :change="change"
            :entry="entry.id"
            :selected="picked.includes(change.id)"
            @update:selected="on => pick(change.id, on)"
          />
        </Stack>
        <Paginator
          v-if="data.changes.meta.total_pages > 1"
          :meta="data.changes.meta"
          :loading="loading"
          route="push"
          align="center"
          class="border-t border-line px-(--hn-panel-p) py-3"
        />
      </Panel>
    </PageBody>
  </Page>
</template>

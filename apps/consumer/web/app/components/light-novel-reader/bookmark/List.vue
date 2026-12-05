<script setup lang="ts">
  import { DataList, Editable, Empty, IconButton, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { Trash2 } from '@lucide/vue'
  import { useReader } from '~/features/light-novel-reader/context'
  import type { BookmarkEntry } from '~/features/light-novel-reader/useReaderBookmarks'

  defineOptions({ name: 'LightNovelReaderBookmarkList' })

  const { bookmarks, engine, jumps, shell } = useReader()
  const { t } = useLocaleText()
  const sorted = computed(() =>
    [...bookmarks.entries.value].sort((a, b) => a.progress - b.progress),
  )

  function open(entry: BookmarkEntry) {
    if (!engine.stack.value || !entry.locator) return
    jumps.remember()
    void engine.goTo({
      sourceLocator: entry.locator,
      projection: { spreadIndex: 0, pageIndex: 0 },
      progress: entry.progress,
      timestamp: Date.now(),
    })
    shell.settle()
  }
</script>

<template>
  <Empty
    v-if="!sorted.length"
    size="sm"
    :title="t('lightNovelReader.bookmark.empty')"
    class="py-10"
  />
  <DataList
    v-else
    :items="sorted"
    item-key="id"
    size="sm"
    :label="t('lightNovelReader.bookmark.label')"
    :min-height="0"
    class="px-3 py-1"
  >
    <template #title="{ item }">
      <Link as="button" type="button" tone="neutral" class="text-start" @click="open(item)">
        {{ item.chapter || t('lightNovelReader.untitledChapter') }}
      </Link>
    </template>
    <template #description="{ item }">
      <Stack gap="xs">
        <Text v-if="item.text" size="sm" tone="muted" class="line-clamp-2">{{ item.text }}</Text>
        <Editable
          :model-value="item.note"
          :on-save="(value: string) => bookmarks.annotate(item, value.trim())"
          multiline
          size="sm"
          :placeholder="t('lightNovelReader.bookmark.note')"
        />
      </Stack>
    </template>
    <template #meta="{ item }">
      <Inline justify="between" align="center" :wrap="false" class="w-full">
        <Text size="sm" tone="faint">{{ timeFromNow(item.createdAt) }}</Text>
        <IconButton
          :label="t('lightNovelReader.bookmark.delete')"
          size="sm"
          variant="ghost"
          tone="neutral"
          @click="bookmarks.remove(item)"
        >
          <Trash2 aria-hidden="true" />
        </IconButton>
      </Inline>
    </template>
  </DataList>
</template>

<script setup lang="ts">
  import { Checkbox, Inline, NavLink, Stack, Text, VirtualList } from '@hina-ui/vue'
  import type { BackendNovelImportPreview } from '~/features/workbench/workbench'

  type Chapter = BackendNovelImportPreview['chapters'][number]

  const props = defineProps<{
    chapters: Chapter[]
    stats: { texts: number; images: number }[]
    current: number
  }>()
  const emit = defineEmits<{
    select: [index: number]
    toggle: [index: number | null, value: boolean]
  }>()
  const { t } = useLocaleText()

  const all = computed(() =>
    props.chapters.every(chapter => chapter.included)
      ? true
      : props.chapters.some(chapter => chapter.included)
        ? 'indeterminate'
        : false,
  )
  const count = (index: number) => {
    const stat = props.stats[index]
    if (stat?.texts) return t('workbench.novel.segments', { count: stat.texts })
    return stat?.images ? t('workbench.novel.import.images', { count: stat.images }) : ''
  }
</script>

<template>
  <Stack
    as="nav"
    gap="none"
    :aria-label="t('workbench.novel.import.outline')"
    class="h-full bg-surface"
  >
    <Inline align="center" gap="sm" :wrap="false" class="h-11 shrink-0 border-b border-line px-4">
      <Checkbox
        :model-value="all"
        size="sm"
        :aria-label="t('workbench.novel.import.includeAll')"
        @update:model-value="value => emit('toggle', null, value === true)"
      />
      <Inline gap="sm" align="center">
        <Text size="sm" weight="semibold">{{ t('common.chapters') }}</Text>
        <Text size="sm" tone="muted" class="tabular-nums">{{ chapters.length }}</Text>
      </Inline>
    </Inline>
    <VirtualList
      :items="chapters"
      :get-key="chapter => `${chapter.from}:${chapter.to}`"
      :estimate-size="40"
      :dynamic="false"
      height="100%"
      :label="t('common.chapters')"
      class="min-h-0 flex-1"
    >
      <template #default="{ item, index }">
        <Inline gap="xs" align="center" :wrap="false" class="h-10 pr-2 pl-4">
          <Checkbox
            :model-value="item.included"
            size="sm"
            :aria-label="t('workbench.novel.import.includeOne', { title: item.title })"
            @update:model-value="value => emit('toggle', index, value === true)"
          />
          <NavLink
            as="button"
            type="button"
            :active="index === current"
            class="min-w-0 flex-1"
            @click="emit('select', index)"
          >
            <Inline gap="sm" align="center" justify="between" :wrap="false" class="w-full">
              <Text
                as="span"
                size="sm"
                :tone="item.included ? undefined : 'faint'"
                truncate
                class="min-w-0"
              >
                {{ item.title }}
              </Text>
              <Text as="span" size="xs" tone="muted" class="shrink-0 tabular-nums">
                {{ count(index) }}
              </Text>
            </Inline>
          </NavLink>
        </Inline>
      </template>
    </VirtualList>
  </Stack>
</template>

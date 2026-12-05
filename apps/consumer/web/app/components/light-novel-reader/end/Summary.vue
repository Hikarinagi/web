<script setup lang="ts">
  import { Card, Grid, Heading, Inline, Stack, Statistic, Text, VisuallyHidden } from '@hina-ui/vue'
  import type { LightNovelVolumeReaderPageData } from '~~/server/api/pages/light-novel-volumes/[id]/reader.get'
  import { useReader } from '~/features/light-novel-reader/context'
  import { readSpan, readTime } from '~/features/light-novel-reader/end'
  import {
    getLightNovelTitle,
    getLightNovelVolumeLabel,
    getLightNovelVolumeTitle,
  } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelReaderEndSummary' })

  const props = defineProps<{ data: LightNovelVolumeReaderPageData }>()

  const { end, highlights, bookmarks } = useReader()
  const { stats } = end
  const { t } = useLocaleText()

  const title = computed(() => getLightNovelVolumeTitle(props.data.volume))
  const lead = computed(() => {
    const label = getLightNovelVolumeLabel(props.data.volume)
    const started = stats.value?.started_at
    return [
      getLightNovelTitle(props.data.light_novel),
      label && label !== title.value ? label : '',
      started ? readSpan(started) : '',
    ].filter(Boolean)
  })
  const cells = computed(() => [
    {
      label: t('lightNovelReader.end.readTime'),
      value: stats.value ? readTime(stats.value.read_time) : null,
      loading: stats.value === undefined,
    },
    {
      label: t('lightNovelReader.highlight.label'),
      value: highlights.entries.value.length,
      loading: false,
    },
    {
      label: t('lightNovelReader.note'),
      value: highlights.entries.value.filter(entry => entry.note).length,
      loading: false,
    },
    {
      label: t('lightNovelReader.bookmark.label'),
      value: bookmarks.entries.value.length,
      loading: false,
    },
  ])
</script>

<template>
  <Stack gap="lg">
    <Inline gap="lg" align="start" :wrap="false">
      <HikariImage
        :src="data.volume.display_cover"
        :alt="title"
        class="aspect-7/10 w-26 shrink-0 rounded-md bg-subtle"
        image-class="object-cover"
        :processing="{ width: 208, quality: 80 }"
      >
        <template #empty><VisuallyHidden /></template>
        <template #error><VisuallyHidden /></template>
      </HikariImage>
      <Stack gap="xs" class="min-w-0 pt-2">
        <Heading :level="2">{{ t('lightNovelReader.end.finished', { title }) }}</Heading>
        <Inline gap="sm">
          <Text v-for="part in lead" :key="part" size="sm" tone="muted">{{ part }}</Text>
        </Inline>
      </Stack>
    </Inline>
    <Grid :cols="2" gap="sm" class="@xl:grid-cols-4">
      <Card v-for="cell in cells" :key="cell.label" data-density="compact">
        <Statistic :label="cell.label" :value="cell.value" :loading="cell.loading" size="sm" />
      </Card>
    </Grid>
  </Stack>
</template>

<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import { mangaChapterLabel } from '@hikarinagi/shared'
  import type { MangaVolumePageData } from '~~/server/api/pages/manga-volumes/[id].get'
  import { useContents } from '~/features/manga/composables/useContents'
  import { chaptersInVolume } from '~/features/manga/volumes'

  defineOptions({ name: 'MangaVolumeChapters' })

  const props = defineProps<{
    volume: MangaVolumePageData['volume']
    volumes: MangaVolumePageData['volumes']
    chapters: MangaVolumePageData['chapters']
    progress: MangaVolumePageData['progress']
  }>()

  const { t } = useLocaleText()
  const scoped = computed(() =>
    chaptersInVolume(props.chapters, props.volume, props.volumes).filter(item => item.readable),
  )
  const contents = useContents(() => ({
    mangaId: props.volume.series_id,
    chapters: scoped.value,
    progress: props.progress,
  }))
  const { units, readIds, currentId, currentPage, signedIn, unit, range } = contents
  const span = computed(() => {
    const first = scoped.value[0]
    const last = scoped.value.at(-1)
    if (!first || !last) return ''
    if (first.id === last.id) return mangaChapterLabel(first)
    return t('manga.volume.span', {
      from: mangaChapterLabel(first),
      to: mangaChapterLabel(last),
    })
  })
</script>

<template>
  <Stack v-if="scoped.length" gap="md">
    <EntrySectionHead id="contents" :title="t('manga.volume.chapters')" :count="scoped.length">
      <template #actions>
        <Text size="sm" tone="muted" class="tabular-nums">{{ span }}</Text>
      </template>
    </EntrySectionHead>
    <MangaContentsBrowser
      v-model:unit="unit"
      v-model:range="range"
      :units="units"
      :current-id="currentId"
      :current-page="currentPage"
      :read-ids="readIds"
      :signed-in="signedIn"
      @select="contents.open"
    />
  </Stack>
</template>

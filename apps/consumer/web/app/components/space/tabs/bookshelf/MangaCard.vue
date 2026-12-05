<script setup lang="ts">
  import { Button, Inline, Progress, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { Play, RotateCcw } from '@lucide/vue'
  import { MANGA_READING_UNIT_NOUN, mangaChapterLabel, mangaReadingUnit } from '@hikarinagi/shared'
  import type { SpaceMangaShelfItem } from '~/features/space/space'
  import { timeFromNow } from '~/utils/time-format'

  defineOptions({ name: 'SpaceTabsBookshelfMangaCard' })

  const props = defineProps<{ item: SpaceMangaShelfItem }>()
  const emit = defineEmits<{ removed: [] }>()

  const { t } = useLocaleText()

  const noun = computed(
    () => MANGA_READING_UNIT_NOUN[mangaReadingUnit(props.item.current_chapter_type)],
  )

  const metaParts = computed(() => {
    const i = props.item
    const serial =
      i.serial_status === 'FINISHED'
        ? t('space.bookshelf.serialFinished', { count: i.total_chapters, unit: noun.value })
        : t('space.bookshelf.serialOngoing', { count: i.total_chapters, unit: noun.value })
    return i.author ? [i.author, serial] : [serial]
  })

  const chapterLabel = computed(() =>
    mangaChapterLabel({
      chapter_type: props.item.current_chapter_type,
      chapter_number: props.item.current_chapter_number,
      volume_number: props.item.current_volume_number,
      title: props.item.current_chapter_title,
      ordinal: props.item.current_chapter_ordinal,
      volume_set: props.item.current_volume_set,
    }),
  )

  const statusParts = computed(() => {
    const i = props.item
    const segments: string[] = []
    if (i.is_finished) {
      segments.push(t('space.bookshelf.finished'))
    } else {
      segments.push(t('space.bookshelf.readTo', { position: chapterLabel.value }))
      if (i.is_latest) segments.push(t('space.bookshelf.latest'))
    }
    segments.push(timeFromNow(i.last_read))
    return segments
  })

  const pct = computed(() => {
    const i = props.item
    if (i.total_chapters <= 0) return 0
    return Math.min(
      100,
      Math.max(0, Math.round((i.current_chapter_index / i.total_chapters) * 100)),
    )
  })

  const readTarget = computed(() => {
    const i = props.item
    const chapterId =
      i.is_finished && i.first_chapter_id ? i.first_chapter_id : i.current_chapter_id
    return `/mangas/${i.manga_id}/read/${chapterId}`
  })
  const ctaLabel = computed(() =>
    props.item.is_finished ? t('space.bookshelf.reread') : t('space.bookshelf.continue'),
  )
</script>

<template>
  <Inline gap="md" align="start" :wrap="false" class="border-b border-line py-4 last:border-b-0">
    <NuxtLink :to="`/mangas/${item.manga_id}`" class="shrink-0">
      <HikariImage
        :src="item.cover"
        :alt="item.title"
        class="h-21 w-15 rounded-md bg-inset"
        image-class="size-full object-cover"
        :processing="{ width: 120, height: 168, fit: 'cover', quality: 80 }"
      />
    </NuxtLink>

    <Stack gap="xs" class="min-w-0 flex-1">
      <Inline gap="sm" align="start" justify="between" :wrap="false">
        <Stack gap="none" class="min-w-0">
          <NuxtLink
            :to="`/mangas/${item.manga_id}`"
            class="block truncate font-semibold transition-colors hover:text-accent-text"
          >
            {{ item.title }}
          </NuxtLink>
          <Inline gap="sm" :wrap="false" class="min-w-0">
            <Text v-for="(part, index) in metaParts" :key="index" size="xs" tone="muted" truncate>
              {{ part }}
            </Text>
          </Inline>
        </Stack>
        <Inline gap="xs" :wrap="false" class="shrink-0">
          <Button
            :as="NuxtLink"
            :to="readTarget"
            size="sm"
            :variant="item.is_finished ? 'outline' : 'solid'"
            :tone="item.is_finished ? 'neutral' : 'accent'"
          >
            <template #icon>
              <component :is="item.is_finished ? RotateCcw : Play" />
            </template>
            {{ ctaLabel }}
          </Button>
          <SpaceTabsBookshelfCardMenu
            kind="manga"
            :work-id="item.manga_id"
            @removed="emit('removed')"
          />
        </Inline>
      </Inline>

      <Inline gap="sm" :wrap="false" class="min-w-0">
        <Text v-for="(part, index) in statusParts" :key="index" size="sm" tone="muted" truncate>
          {{ part }}
        </Text>
      </Inline>
      <Inline gap="sm" :wrap="false">
        <Progress
          :value="pct"
          size="sm"
          :aria-label="t('space.bookshelf.progress')"
          class="max-w-sm flex-1"
        />
        <Text as="span" size="xs" weight="medium" class="shrink-0">
          {{
            t('space.bookshelf.chapterProgress', {
              current: item.current_chapter_index,
              total: item.total_chapters,
            })
          }}
        </Text>
      </Inline>
    </Stack>
  </Inline>
</template>

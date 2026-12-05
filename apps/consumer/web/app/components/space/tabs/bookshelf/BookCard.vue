<script setup lang="ts">
  import { Button, Inline, Progress, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { Play, RotateCcw } from '@lucide/vue'
  import type { SpaceBookshelfItem } from '~/features/space/space'
  import { getLightNovelVolumeLabel } from '~/utils/media/light-novel'
  import { timeFromNow } from '~/utils/time-format'

  defineOptions({ name: 'SpaceTabsBookshelfBookCard' })

  const props = defineProps<{ item: SpaceBookshelfItem }>()
  const emit = defineEmits<{ removed: [] }>()

  const { t } = useLocaleText()

  const metaParts = computed(() => {
    const total = t('space.bookshelf.totalVolumes', { count: props.item.total_volumes })
    return props.item.author ? [props.item.author, total] : [total]
  })

  const statusParts = computed(() => {
    const i = props.item
    const vol = i.current_volume_number
      ? getLightNovelVolumeLabel({
          volume_label: null,
          volume_number: i.current_volume_number,
          volume_set: i.current_volume_set,
        })
      : null
    const segments: string[] = []
    if (i.is_finished) {
      segments.push(t('space.bookshelf.finished'))
      if (vol) segments.push(vol)
    } else if (i.percentage <= 0) {
      segments.push(t('space.bookshelf.notStarted'))
      if (vol) segments.push(vol)
    } else {
      segments.push(
        vol ? t('space.bookshelf.readTo', { position: vol }) : t('space.bookshelf.reading'),
      )
      if (i.current_chapter_title) segments.push(i.current_chapter_title)
    }
    segments.push(timeFromNow(i.last_read))
    return segments
  })

  const pct = computed(() => Math.min(100, Math.max(0, Math.round(props.item.percentage))))
  const ctaLabel = computed(() =>
    props.item.is_finished
      ? t('space.bookshelf.reread')
      : props.item.percentage > 0
        ? t('space.bookshelf.continue')
        : t('space.bookshelf.start'),
  )
</script>

<template>
  <Inline gap="md" align="start" :wrap="false" class="border-b border-line py-4 last:border-b-0">
    <NuxtLink :to="`/light-novels/${item.light_novel_id}`" class="shrink-0">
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
            :to="`/light-novels/${item.light_novel_id}`"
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
            :to="`/light-novel-volumes/${item.current_volume_id}/read`"
            target="_blank"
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
            kind="novel"
            :work-id="item.light_novel_id"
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
        <Text as="span" size="xs" weight="medium" class="shrink-0">{{ pct }}%</Text>
      </Inline>
    </Stack>
  </Inline>
</template>

<script setup lang="ts">
  import { Inline, ScrollArea, Stack, Text } from '@hina-ui/vue'
  import type { LightNovelVolumePageData } from '~~/server/api/pages/light-novel-volumes/[id].get'
  import { monthText } from '~/features/entry/date'
  import { getLightNovelVolumeLabel } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelVolumeSeriesStrip' })
  defineProps<{
    volumes: LightNovelVolumePageData['volumes']
    current: number
    set: LightNovelVolumePageData['set_name']
  }>()
  const { t } = useLocaleText()
  const label = (volume: LightNovelVolumePageData['volumes'][number]) =>
    getLightNovelVolumeLabel({ ...volume, volume_set: null })

  const area = useTemplateRef<InstanceType<typeof ScrollArea>>('area')
  const today = new Date().toISOString().slice(0, 10)
  const dateLine = (date: string | null | undefined, precision: string | null) => {
    if (!date) return ''
    return date.slice(0, 10) > today ? t('common.volume.unreleased') : monthText(date, precision)
  }

  watch(
    () => area.value?.viewport,
    viewport => {
      const item = viewport?.querySelector<HTMLElement>('[data-current="true"]')
      if (!viewport || !item) return
      const offset = item.getBoundingClientRect().left - viewport.getBoundingClientRect().left
      viewport.scrollLeft += offset - (viewport.clientWidth - item.offsetWidth) / 2
    },
    { flush: 'post' },
  )
</script>

<template>
  <EntrySectionHead id="series" :title="t('common.volume.sameSeries')" :count="volumes.length">
    <template v-if="set" #actions>
      <Text size="sm" tone="muted" truncate class="min-w-0">{{ set }}</Text>
    </template>
  </EntrySectionHead>
  <ScrollArea ref="area" direction="horizontal" class="-mx-4 lg:-mx-2">
    <Inline gap="md" align="end" :wrap="false" class="w-max px-4 pt-2 pb-3 lg:px-2">
      <NuxtLink
        v-for="volume in volumes"
        :key="volume.id"
        :to="`/light-novel-volumes/${volume.id}`"
        :data-current="volume.id === current"
        :aria-current="volume.id === current ? 'page' : undefined"
        class="block shrink-0 hn-interactive rounded-md"
      >
        <Stack
          gap="xs"
          class="transition-opacity duration-(--hn-duration-fast)"
          :class="volume.id === current ? 'w-28' : 'w-22 opacity-75 hover:opacity-100'"
        >
          <EntryBookCover
            :media="volume.display_cover"
            :alt="t('common.volumeCoverAlt', { label: label(volume) })"
            :width="240"
            :class="
              volume.id === current
                ? 'ring-2! ring-accent! ring-offset-2 ring-offset-(--hn-bg-canvas)'
                : undefined
            "
          />
          <Text
            size="sm"
            :weight="volume.id === current ? 'semibold' : 'normal'"
            truncate
            class="tabular-nums"
          >
            {{ label(volume) }}
          </Text>
          <Text size="xs" tone="muted" class="tabular-nums">
            {{ dateLine(volume.publication_date, volume.publication_date_precision) }}
          </Text>
        </Stack>
      </NuxtLink>
    </Inline>
  </ScrollArea>
</template>

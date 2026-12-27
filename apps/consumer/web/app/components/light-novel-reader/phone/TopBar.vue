<script setup lang="ts">
  import { Heading, IconButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { ArrowLeft, CircleQuestionMark } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { LightNovelVolumeReaderPageData } from '~~/server/api/pages/light-novel-volumes/[id]/reader.get'
  import { useReader } from '~/features/light-novel-reader/context'
  import { getLightNovelTitle, getLightNovelVolumeTitle } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelReaderPhoneTopBar' })

  const props = defineProps<{ data: LightNovelVolumeReaderPageData }>()

  const { location, settings, shelf, tour } = useReader()
  const { title, current } = location
  const series = computed(() => getLightNovelTitle(props.data.light_novel))
  const { t } = useLocaleText()
</script>

<template>
  <Inline
    as="header"
    :wrap="false"
    align="center"
    gap="xs"
    class="absolute inset-x-0 top-0 z-10 border-b border-line bg-veil px-1 pb-1 backdrop-blur-md"
  >
    <Heading :level="1" class="sr-only">
      {{ series }} {{ getLightNovelVolumeTitle(data.volume) }}
    </Heading>
    <IconButton
      :label="t('lightNovelReader.backToVolume')"
      :as="NuxtLink"
      :to="`/light-novel-volumes/${data.volume.id}`"
    >
      <ArrowLeft aria-hidden="true" />
    </IconButton>
    <Stack gap="none" align="start" class="min-w-0 flex-1">
      <LightNovelReaderVolumeMenu :data="data" />
      <Text v-if="title || current" size="xs" tone="muted" truncate class="max-w-full px-3">
        {{ title || current?.label }}
      </Text>
    </Stack>
    <template v-if="data.reader">
      <ShelfToggle :shelf="shelf.shelf" />
      <LightNovelReaderBookmarkToggle />
      <IconButton
        v-if="settings.device.value.showGuide && settings.device.value.flow === 'paged'"
        :label="t('lightNovelReader.guide')"
        variant="ghost"
        data-tour="guide"
        @click="tour.start()"
      >
        <CircleQuestionMark aria-hidden="true" />
      </IconButton>
      <LightNovelReaderMore />
    </template>
  </Inline>
</template>

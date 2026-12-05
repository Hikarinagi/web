<script setup lang="ts">
  import { Button, Center, Empty } from '@hina-ui/vue'
  import { AlertCircle, FileX, MonitorX, RefreshCw, Timer, WifiOff } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { MessageKey } from '~~/i18n/keys'
  import type { LightNovelVolumeReaderPageData } from '~~/server/api/pages/light-novel-volumes/[id]/reader.get'
  import { useReader } from '~/features/light-novel-reader/context'
  import type { ReaderFailure } from '~/features/light-novel-reader/useReaderEngine'

  defineOptions({ name: 'LightNovelReaderStageFailure' })

  const props = defineProps<{ data: LightNovelVolumeReaderPageData }>()

  const { engine } = useReader()
  const { t } = useLocaleText()

  const COPY: Record<
    ReaderFailure,
    {
      title: MessageKey
      description: MessageKey
      retry?: MessageKey
      app?: MessageKey
      back?: MessageKey
    }
  > = {
    sessions: {
      title: 'lightNovelReader.failure.sessions.title',
      description: 'lightNovelReader.failure.sessions.description',
      retry: 'common.retry',
      back: 'lightNovelReader.backToVolume',
    },
    quota: {
      title: 'lightNovelReader.failure.quota.title',
      description: 'lightNovelReader.failure.quota.description',
      retry: 'common.retry',
      back: 'lightNovelReader.backToVolume',
    },
    changed: {
      title: 'lightNovelReader.failure.changed.title',
      description: 'lightNovelReader.failure.changed.description',
      retry: 'lightNovelReader.failure.reopen',
    },
    missing: {
      title: 'lightNovelReader.failure.missing.title',
      description: 'lightNovelReader.failure.missing.description',
      back: 'lightNovelReader.failure.addEpub',
    },
    withdrawn: {
      title: 'lightNovelReader.failure.withdrawn.title',
      description: 'lightNovelReader.failure.withdrawn.description',
      back: 'lightNovelReader.backToVolume',
    },
    unavailable: {
      title: 'lightNovelReader.failure.unavailable.title',
      description: 'lightNovelReader.failure.unavailable.description',
      retry: 'common.retry',
      back: 'lightNovelReader.backToVolume',
    },
    network: {
      title: 'lightNovelReader.failure.network.title',
      description: 'lightNovelReader.failure.network.description',
      retry: 'common.retry',
    },
    engine: {
      title: 'lightNovelReader.failure.engine.title',
      description: 'lightNovelReader.failure.engine.description',
      retry: 'common.retry',
      back: 'lightNovelReader.backToVolume',
    },
    webgl: {
      title: 'lightNovelReader.failure.webgl.title',
      description: 'lightNovelReader.failure.webgl.description',
      app: 'common.downloadApp',
      back: 'lightNovelReader.backToVolume',
    },
  }

  const ICONS = {
    sessions: Timer,
    quota: Timer,
    changed: RefreshCw,
    missing: FileX,
    withdrawn: FileX,
    unavailable: AlertCircle,
    network: WifiOff,
    engine: AlertCircle,
    webgl: MonitorX,
  } satisfies Record<ReaderFailure, unknown>

  const copy = computed(() => COPY[engine.failure.value ?? 'network'])
  const icon = computed(() => ICONS[engine.failure.value ?? 'network'])
</script>

<template>
  <Center class="absolute inset-0 bg-canvas p-4">
    <Empty :title="t(copy.title)" :description="t(copy.description)" class="max-w-sm">
      <template #icon><component :is="icon" aria-hidden="true" /></template>
      <template #actions>
        <Button v-if="copy.retry" size="sm" @click="engine.open()">{{ t(copy.retry) }}</Button>
        <Button v-if="copy.app" size="sm" :as="NuxtLink" to="/app">{{ t(copy.app) }}</Button>
        <Button
          v-if="copy.back"
          size="sm"
          :variant="copy.retry || copy.app ? 'ghost' : 'solid'"
          :tone="copy.retry || copy.app ? 'neutral' : 'accent'"
          :as="NuxtLink"
          :to="`/light-novel-volumes/${props.data.volume.id}`"
        >
          {{ t(copy.back) }}
        </Button>
      </template>
    </Empty>
  </Center>
</template>

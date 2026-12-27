<script setup lang="ts">
  import { Inline } from '@hina-ui/vue'
  import { ArrowRight, BookOpen, Pencil, Star } from '@lucide/vue'
  import type { LightNovelPageData } from '~~/server/api/pages/light-novels/[id].get'
  import type { WorkStatusOption } from '~/components/work/StatusMenu.vue'
  import { useLightNovelRate } from '~/features/light-novel/useLightNovelRate'
  import {
    LIGHT_NOVEL_STATUS_ORDER,
    LIGHT_NOVEL_STATUS_SUB,
    type LightNovelRate,
    type LightNovelRateStatus,
  } from '~/features/light-novel/rate'
  import { LIGHT_NOVEL_STATUS_ICON as STATUS_ICON } from '~/features/rate/status-icon'
  import { getLightNovelVolumeLabel, getLightNovelVolumeTitle } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelHeroCta' })

  const props = defineProps<{
    lightNovelId: number
    title: string
    volumes: LightNovelPageData['volumes']
    every: LightNovelPageData['volumes']
    myRate: LightNovelRate | null
    favorited: boolean
    progress: LightNovelPageData['progress']
  }>()

  const { t } = useLocaleText()
  const startTarget = computed(() => {
    const readable = props.volumes.filter(volume => volume.online_reading_available)
    const pool = readable.length ? readable : props.volumes
    return [...pool].sort(compareVolumes)[0] ?? null
  })
  const canRead = computed(() => props.volumes.some(volume => volume.online_reading_available))
  const startLabel = computed(() =>
    startTarget.value
      ? (getLightNovelVolumeLabel(startTarget.value) ?? t('lightNovel.hero.firstVolume'))
      : '',
  )
  const downloadable = computed(() =>
    [...props.volumes]
      .filter(volume => volume.online_reading_available)
      .sort(compareVolumes)
      .map(volume => ({
        id: volume.id,
        label: getLightNovelVolumeLabel(volume) ?? getLightNovelVolumeTitle(volume),
      })),
  )
  const continueInfo = computed(() => {
    const cid = props.progress?.continue_volume_id
    if (!cid) return null
    const entry = props.progress?.progresses.find(item => item.volume_id === cid)
    const volume = props.every.find(item => item.id === cid)
    if (!entry || !volume) return null
    return {
      volumeId: cid,
      volumeLabel: getLightNovelVolumeLabel(volume) || getLightNovelVolumeTitle(volume),
      chapterTitle: entry.current_chapter_title,
      percentage: entry.percentage,
    }
  })
  const continueOpen = ref(false)
  const pickerTitle = computed(() => t('lightNovel.hero.favoritePicker', { title: props.title }))

  const rateCtl = useLightNovelRate(props.lightNovelId, props.myRate)

  const statusOptions: WorkStatusOption[] = LIGHT_NOVEL_STATUS_ORDER.map(value => ({
    value,
    label: codeText('lightNovelRateStatus', value),
    sub: t(LIGHT_NOVEL_STATUS_SUB[value]),
    icon: STATUS_ICON[value],
  }))

  const dialogOpen = ref(false)
  const rateMode = computed<'chip' | 'prompt' | 'hidden'>(() => {
    if (rateCtl.status.value === 'PLAN') return 'hidden'
    if (rateCtl.score.value != null) return 'chip'
    if (rateCtl.status.value != null) return 'prompt'
    return 'hidden'
  })

  function compareVolumes(
    left: LightNovelPageData['volumes'][number],
    right: LightNovelPageData['volumes'][number],
  ) {
    return (
      dateValue(left.publication_date) - dateValue(right.publication_date) ||
      numberValue(left.volume_number) - numberValue(right.volume_number) ||
      left.id - right.id
    )
  }

  function dateValue(value: string | Date | null | undefined) {
    if (value instanceof Date) return value.getTime()
    if (typeof value !== 'string' || !value) return Number.POSITIVE_INFINITY
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY
  }

  function numberValue(value: number | null | undefined) {
    return value ?? Number.POSITIVE_INFINITY
  }

  function readStart() {
    if (!startTarget.value) return
    void navigateTo(`/light-novel-volumes/${startTarget.value.id}/read`, {
      open: { target: '_blank' },
    })
  }
</script>

<template>
  <Inline gap="sm" align="center">
    <Button v-if="continueInfo" class="w-full sm:w-auto" @click="continueOpen = true">
      <template #icon>
        <BookOpen aria-hidden="true" />
      </template>
      {{ t('lightNovel.hero.continue', { label: continueInfo.volumeLabel }) }}
    </Button>
    <Button
      v-else-if="canRead && startTarget"
      login-required
      class="w-full sm:w-auto"
      @click="readStart"
    >
      <template #icon>
        <BookOpen aria-hidden="true" />
      </template>
      {{ t('lightNovel.hero.startFrom', { label: startLabel }) }}
    </Button>
    <Button v-else class="w-full sm:w-auto" disabled>
      <template #icon>
        <BookOpen aria-hidden="true" />
      </template>
      {{ t('common.startReading') }}
    </Button>

    <WorkStatusMenu
      tone="neutral"
      :status="rateCtl.status.value"
      :status-private="rateCtl.statusPrivate.value"
      :options="statusOptions"
      :busy="rateCtl.pending.value"
      @select="(value, priv) => rateCtl.setStatus(value as LightNovelRateStatus, priv)"
      @clear="rateCtl.remove"
      @privacy="rateCtl.setPrivacy"
    />

    <Button v-if="rateMode === 'chip'" variant="soft" tone="neutral" @click="dialogOpen = true">
      <template #icon>
        <Star class="fill-current text-warning" />
      </template>
      {{ rateCtl.score.value?.toFixed(1) }}
      <template #trailing>
        <Pencil class="text-muted" />
      </template>
    </Button>
    <Button
      v-else-if="rateMode === 'prompt'"
      login-required
      variant="soft"
      tone="neutral"
      @click="dialogOpen = true"
    >
      {{ t('common.rate.write') }}
      <template #trailing><ArrowRight /></template>
    </Button>

    <FavoriteToggle
      :id="lightNovelId"
      type="light_novel"
      :initial-favorited="favorited"
      variant="icon"
      size="md"
      :picker-title="pickerTitle"
    />
    <ShareButton :to="`/light-novels/${lightNovelId}`" :tooltip="t('common.share')" size="md" />
    <LightNovelVolumeDownloadAction
      v-if="canRead"
      :series-id="lightNovelId"
      :title="title"
      :volumes="downloadable"
    />
    <WorkEditButton resource-type="light-novel" :resource-id="lightNovelId" />

    <LightNovelRateDialog
      v-model:visible="dialogOpen"
      :light-novel-id="lightNovelId"
      :rate="rateCtl.rate.value"
      :work-title="title"
      :upsert="rateCtl.upsert"
      :remove="rateCtl.remove"
    />

    <LightNovelHeroContinueDialog
      v-if="continueInfo"
      v-model:visible="continueOpen"
      :work-title="title"
      :volume-id="continueInfo.volumeId"
      :volume-label="continueInfo.volumeLabel"
      :chapter-title="continueInfo.chapterTitle"
      :percentage="continueInfo.percentage"
    />
  </Inline>
</template>

<script setup lang="ts">
  import { DropdownMenuItem, Inline, SplitButton } from '@hina-ui/vue'
  import { BookOpen, RotateCcw, Sparkles } from '@lucide/vue'
  import { mangaChapterLabel } from '@hikarinagi/shared'
  import type { MangaPageData } from '~~/server/api/pages/mangas/[id].get'
  import type { WorkStatusOption } from '~/components/work/StatusMenu.vue'
  import { useMangaRate } from '~/features/manga/useMangaRate'
  import { MANGA_STATUS_ORDER, MANGA_STATUS_SUB, type MangaRateStatus } from '~/features/manga/rate'
  import { MANGA_STATUS_ICON as STATUS_ICON } from '~/features/rate/status-icon'
  import { contentsUnits, continueTarget } from '~/features/manga/contents'
  import { useShelf } from '~/features/shelf/useShelf'

  defineOptions({ name: 'MangaHeroCta' })

  const props = defineProps<{
    mangaId: number
    title: string
    chapters: MangaPageData['chapters']
    sets: MangaPageData['sets']
    myRate: MangaPageData['my_rate']
    progress: MangaPageData['progress']
    favorited: boolean
  }>()

  const { t } = useLocaleText()
  const pickerTitle = computed(() => t('common.favoritePicker', { title: props.title }))

  const units = computed(() => contentsUnits(props.chapters, props.sets))
  const latest = computed(() => units.value.chapter.at(-1) ?? null)
  const first = computed(() => units.value.chapter[0] ?? null)
  const target = computed(() =>
    continueTarget(units.value, props.progress, new Set(props.progress?.read_chapter_ids ?? [])),
  )

  const rateCtl = useMangaRate(props.mangaId, props.myRate)
  const shelf = useShelf({
    kind: 'manga',
    id: props.mangaId,
    rate: rateCtl.rate,
    kept: () => props.progress?.on_shelf ?? false,
  })

  function mark(value: MangaRateStatus, priv: boolean) {
    return shelf.mark(() => rateCtl.setStatus(value, priv))
  }

  const statusOptions: WorkStatusOption[] = MANGA_STATUS_ORDER.map(value => ({
    value,
    label: codeText('mangaRateStatus', value),
    sub: t(MANGA_STATUS_SUB[value]),
    icon: STATUS_ICON[value],
  }))

  function read(chapterId: number) {
    void navigateTo(`/mangas/${props.mangaId}/read/${chapterId}`)
  }
</script>

<template>
  <Inline gap="sm" align="center">
    <SplitButton
      v-if="target"
      :label="t('common.read')"
      :menu-label="t('manga.cta.moreOptions')"
      align="start"
      class="w-full sm:w-auto [&>*:first-child]:flex-1"
      @click="read(target.id)"
    >
      <template #icon><BookOpen /></template>
      {{ target.resume ? t('common.continueReading') : t('common.startReading') }}
      {{ target.label }}
      <template #content>
        <DropdownMenuItem v-if="latest" @select="read(latest.id)">
          <template #icon><Sparkles /></template>
          {{ t('manga.cta.readLatest', { label: mangaChapterLabel(latest) }) }}
        </DropdownMenuItem>
        <DropdownMenuItem v-if="target.resume && first" @select="read(first.id)">
          <template #icon><RotateCcw /></template>
          {{ t('manga.cta.restart', { label: mangaChapterLabel(first) }) }}
        </DropdownMenuItem>
      </template>
    </SplitButton>

    <Inline gap="sm" :wrap="false" class="max-sm:w-full">
      <ShelfButton :shelf="shelf" class="max-sm:flex-1" />
      <WorkStatusMenu
        short
        class="max-sm:flex-1"
        :tone="target ? 'neutral' : 'accent'"
        :status="rateCtl.status.value"
        :status-private="rateCtl.statusPrivate.value"
        :options="statusOptions"
        :busy="rateCtl.pending.value"
        @select="(value, priv) => mark(value as MangaRateStatus, priv)"
        @clear="shelf.mark(rateCtl.remove)"
        @privacy="rateCtl.setPrivacy"
      />
    </Inline>

    <FavoriteToggle
      :id="mangaId"
      type="manga"
      :initial-favorited="favorited"
      variant="icon"
      size="md"
      :picker-title="pickerTitle"
    />
    <ShareButton :to="`/mangas/${mangaId}`" :tooltip="t('common.share')" size="md" />
    <MangaDownloadAction :id="mangaId" :title="title" :chapters="chapters" />
    <WorkEditButton resource-type="manga" :resource-id="mangaId" />
  </Inline>
</template>

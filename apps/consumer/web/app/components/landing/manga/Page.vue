<script setup lang="ts">
  import { Grid, Stack, VisuallyHidden } from '@hina-ui/vue'
  import type { MangasPageData } from '~~/server/api/pages/mangas.get'
  import { chapterLabel, dayLabel, daysBetween, relativeDay } from '~/features/landing/labels'
  import { mangaWork } from '~/features/landing/works'

  defineOptions({ name: 'LandingMangaPage' })
  const props = defineProps<{ data: MangasPageData }>()
  const { t } = useLocaleText()

  const since = (at: string) => {
    const days = daysBetween(at.slice(0, 10), props.data.today)
    return days <= 0 ? t('common.today') : t('landing.manga.daysAgo', { days })
  }
  const lead = computed(() =>
    [
      {
        title: t('landing.manga.updated'),
        items: props.data.updated.map(item => ({
          work: mangaWork(item),
          to: item.chapter ? `/mangas/${item.id}/read/${item.chapter.id}` : `/mangas/${item.id}`,
          chapter: chapterLabel(item.chapter),
          note: item.chapter
            ? t('landing.manga.updatedOn', {
                day: relativeDay(item.chapter.at.slice(0, 10), props.data.today),
              })
            : '',
        })),
      },
      {
        title: t('common.continueReading'),
        items: props.data.reading.map(item => ({
          work: {
            id: item.manga_id,
            to: `/mangas/${item.manga_id}`,
            title: item.title,
            sub: item.author ?? '',
            cover: item.cover,
          },
          to: `/mangas/${item.manga_id}/read/${item.current_chapter_id}`,
          chapter: item.current_chapter_type
            ? chapterLabel({
                type: item.current_chapter_type,
                number: item.current_chapter_number,
                title: item.current_chapter_title,
                volume_number: item.current_volume_number,
                volume_set: item.current_volume_set,
              })
            : '',
          note: t('landing.manga.lastRead', { since: since(item.last_read) }),
          progress: item.total_chapters
            ? Math.min(1, item.current_chapter_index / item.total_chapters)
            : undefined,
        })),
      },
    ].filter(row => row.items.length),
  )
  const charts = computed(() =>
    [
      {
        title: t('landing.manga.newSerials'),
        rows: props.data.serials.map(item => ({
          work: mangaWork(item),
          note: item.publication_date
            ? t('landing.manga.serialStart', {
                date: dayLabel(item.publication_date.slice(0, 10)),
              })
            : '',
        })),
      },
      {
        title: t('landing.acclaimed.manga'),
        rows: props.data.finished.map(item => ({
          work: mangaWork(item),
          note: item.chapters ? t('landing.manga.chapterCount', { count: item.chapters }) : '',
        })),
      },
    ].filter(chart => chart.rows.length),
  )
</script>

<template>
  <Stack gap="none" class="-mt-(--app-header-height) pb-16">
    <VisuallyHidden as="h1">{{ t('common.kind.manga') }}</VisuallyHidden>
    <LandingUpdateStage :days="data.days" :today="data.today" :selected="data.selected_day" />
    <Stack gap="none" class="mx-auto w-full max-w-(--entry-container) gap-12 px-4 lg:px-6">
      <LandingLead v-if="lead.length" :rows="lead" ratio="2/3" />
      <RankingShowcase v-if="data.ranking.length" medium="mangas">
        <MangaRankingRow v-for="item in data.ranking" :key="item.id" :item="item" />
      </RankingShowcase>
      <LandingSection
        v-for="row in data.similar"
        :key="row.ref.id"
        :title="t('landing.similar', { title: row.ref.title })"
      >
        <LandingSimilar :works="row.items.map(mangaWork)" ratio="2/3" />
      </LandingSection>
      <Grid
        v-if="charts.length"
        gap="xl"
        :class="charts.length > 1 ? 'lg:grid-cols-2 lg:gap-x-10' : ''"
      >
        <LandingSection v-for="chart in charts" :key="chart.title" :title="chart.title">
          <LandingChart :rows="chart.rows" ratio="2/3" :columns="charts.length === 1 ? 4 : 2" />
        </LandingSection>
      </Grid>
      <LandingSection :title="t('landing.forYou')">
        <LandingFeed
          :key="data.feed.cursor ?? 'end'"
          path="/api/v3/landing/mangas/feed"
          :initial="data.feed"
          :banners="data.banners"
          kind="manga"
        />
      </LandingSection>
    </Stack>
  </Stack>
</template>

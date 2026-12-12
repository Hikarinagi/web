<script setup lang="ts">
  import { Grid, Stack, VisuallyHidden } from '@hina-ui/vue'
  import type { GalgamesPageData } from '~~/server/api/pages/galgames.get'
  import { galgameWork } from '~/features/landing/works'

  defineOptions({ name: 'LandingGalgamePage' })
  const props = defineProps<{ data: GalgamesPageData }>()
  const { t } = useLocaleText()

  const charts = computed(() =>
    [
      {
        title: t('landing.galgame.mostPlayed'),
        rows: props.data.playing.map(item => ({
          work: galgameWork(item),
          note: t('landing.galgame.playing', { count: item.people }),
        })),
      },
      {
        title: t('landing.galgame.topRated'),
        rows: props.data.rated.map(item => ({
          work: galgameWork(item),
          score: item.score,
          rated: item.people,
        })),
      },
    ].filter(chart => chart.rows.length),
  )
</script>

<template>
  <Stack gap="none" class="-mt-(--app-header-height) pb-16">
    <VisuallyHidden as="h1">Galgame</VisuallyHidden>
    <LandingGalgameHero
      v-if="data.slides.length"
      :items="data.slides"
      :today="data.today"
      :token="data.stage_token"
    />
    <Stack
      gap="none"
      :class="
        cn(
          'mx-auto w-full max-w-(--entry-container) gap-12 px-4 lg:px-6',
          !data.slides.length && 'pt-(--landing-stage-top)',
        )
      "
    >
      <LandingGalgameCalendarBoard
        v-if="data.schedule.length"
        :items="data.schedule"
        :today="data.today"
      />
      <LandingSection v-if="data.hot.length" :title="t('landing.hotThisWeek')">
        <LandingPodiumGame :items="data.hot" />
      </LandingSection>
      <LandingSection
        v-for="row in data.similar"
        :key="row.ref.id"
        :title="t('landing.similar', { title: row.ref.title })"
      >
        <LandingSimilar :works="row.items.map(galgameWork)" ratio="3/4" />
      </LandingSection>
      <Grid
        v-if="charts.length"
        gap="xl"
        :class="charts.length > 1 ? 'lg:grid-cols-2 lg:gap-x-10' : ''"
      >
        <LandingSection v-for="chart in charts" :key="chart.title" :title="chart.title">
          <LandingChart :rows="chart.rows" ratio="3/4" :columns="charts.length === 1 ? 4 : 2" />
        </LandingSection>
      </Grid>
      <LandingSection :title="t('landing.forYou')">
        <LandingFeed
          :key="data.feed.cursor ?? 'end'"
          path="/api/v3/landing/galgames/feed"
          :initial="data.feed"
          :banners="data.banners"
          kind="galgame"
        />
      </LandingSection>
    </Stack>
  </Stack>
</template>

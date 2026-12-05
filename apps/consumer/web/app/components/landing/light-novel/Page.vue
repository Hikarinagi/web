<script setup lang="ts">
  import { Stack, VisuallyHidden } from '@hina-ui/vue'
  import type { LightNovelsPageData } from '~~/server/api/pages/light-novels.get'
  import { dayLabel, novelReading, volumeLabel } from '~/features/landing/labels'
  import { novelWork } from '~/features/landing/works'

  defineOptions({ name: 'LandingLightNovelPage' })
  const props = defineProps<{ data: LightNovelsPageData }>()
  const { t } = useLocaleText()

  const lead = computed(() =>
    [
      {
        title: t('landing.lightNovel.fresh'),
        items: props.data.fresh.map(item => ({
          work: novelWork(item),
          to: `/light-novel-volumes/${item.volume.id}`,
          note: [
            volumeLabel(item.volume),
            item.volume.release_date
              ? t('common.released', { date: dayLabel(item.volume.release_date) })
              : '',
          ]
            .filter(Boolean)
            .join(t('common.commaSeparator')),
        })),
      },
      {
        title: t('landing.continueReading'),
        items: props.data.reading.map(item => ({
          work: {
            id: item.light_novel_id,
            to: `/light-novels/${item.light_novel_id}`,
            title: item.title,
            sub: item.author ?? '',
            cover: item.current_volume_cover,
          },
          to: `/light-novel-volumes/${item.current_volume_id}/read`,
          ...novelReading(item),
        })),
      },
    ].filter(row => row.items.length),
  )
  const finished = computed(() =>
    props.data.finished.map(item => ({
      work: novelWork(item),
      note: t('landing.volumeCount', { count: item.volume_count }),
    })),
  )
</script>

<template>
  <Stack gap="none" class="-mt-(--app-header-height) pb-16">
    <VisuallyHidden as="h1">{{ t('common.kind.lightNovel') }}</VisuallyHidden>
    <LandingVolumeStage v-if="data.volumes.length" :volumes="data.volumes" :today="data.today" />
    <Stack
      gap="none"
      :class="
        cn(
          'mx-auto w-full max-w-(--entry-container) gap-12 px-4 lg:px-6',
          !data.volumes.length && 'pt-(--landing-stage-top)',
        )
      "
    >
      <LandingLead v-if="lead.length" :rows="lead" ratio="2/3" />
      <RankingShowcase v-if="data.ranking.length" medium="light-novels">
        <LightNovelRankingRow v-for="item in data.ranking" :key="item.id" :item="item" />
      </RankingShowcase>
      <LandingSection
        v-for="row in data.similar"
        :key="row.ref.id"
        :title="t('landing.similar', { title: row.ref.title })"
      >
        <LandingSimilar :works="row.items.map(novelWork)" ratio="2/3" />
      </LandingSection>
      <LandingSection v-if="finished.length" :title="t('landing.lightNovel.finished')">
        <LandingChart :rows="finished" ratio="2/3" :columns="4" />
      </LandingSection>
      <LandingSection :title="t('landing.forYou')">
        <LandingFeed
          :key="data.feed.cursor ?? 'end'"
          path="/api/v3/landing/light-novels/feed"
          :initial="data.feed"
          :banners="data.banners"
          kind="light_novel"
        />
      </LandingSection>
    </Stack>
  </Stack>
</template>

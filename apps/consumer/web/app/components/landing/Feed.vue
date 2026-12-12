<script setup lang="ts">
  import { Grid, Stack } from '@hina-ui/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import type { ComponentPublicInstance } from 'vue'
  import { reasonLabel, type LandingKind } from '~/features/landing/labels'
  import { PROMO_SLOTS } from '@hikarinagi/shared'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { fillAt, type PromoPlacement } from '~/features/promotion/placement'
  import {
    useLandingFeed,
    type LandingFeedItem,
    type LandingFeedPath,
  } from '~/features/landing/useLandingFeed'
  import { galgameWork, mangaWork, novelWork } from '~/features/landing/works'

  type GalgameFeedItem = ApiData<'/api/v3/landing/galgames/feed', 'get'>['items'][number]
  type NovelFeedItem = ApiData<'/api/v3/landing/light-novels/feed', 'get'>['items'][number]
  type MangaFeedItem = ApiData<'/api/v3/landing/mangas/feed', 'get'>['items'][number]

  defineOptions({ name: 'LandingFeed' })
  const props = defineProps<{
    path: LandingFeedPath
    initial: { items: LandingFeedItem[]; cursor: string | null }
    kind: LandingKind
    banners: PromoPlacement
  }>()

  const { items, loading, failed, done, load } = useLandingFeed(props.path, props.initial)
  const batch = 24
  const slot = `${props.kind.toUpperCase() as Uppercase<LandingKind>}_LANDING_FEED` as const
  const every = usePromoPreview().value ? 1 : PROMO_SLOTS[slot].every
  const entries = computed(() =>
    items.value.flatMap((item, index) => {
      const work =
        props.kind === 'galgame'
          ? galgameWork(item as GalgameFeedItem)
          : props.kind === 'light_novel'
            ? novelWork(item as NovelFeedItem)
            : mangaWork(item as MangaFeedItem)
      const card = {
        key: `work-${work.id}`,
        work,
        reason: reasonLabel(item.reason, props.kind),
        spot: index === every * batch - 1 && !props.banners.fills.length,
      }
      const ended = (index + 1) % batch === 0 ? (index + 1) / batch : 0
      const fill = fillAt(ended, props.banners.fills, every)
      return fill ? [card, { key: `banner-${ended}`, fill, spot: ended === every }] : [card]
    }),
  )
  const spot = useTemplateRef<ComponentPublicInstance[]>('spot')
  usePromoView(
    () => spot.value?.[0],
    () => props.banners.token,
    { edge: 'bottom' },
  )
</script>

<template>
  <Stack gap="md">
    <Grid
      :cols="3"
      class="grid-flow-row-dense gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-8"
    >
      <template v-for="entry in entries" :key="entry.key">
        <Stack v-if="'fill' in entry" gap="none" class="col-span-full" :data-promo-slot="slot">
          <PromotionBanner :fill="entry.fill" :spot="entry.spot ? banners.token : null" />
        </Stack>
        <BrowseWorkCard
          v-else
          :ref="entry.spot ? 'spot' : undefined"
          :to="entry.work.to"
          :title="entry.work.title"
          :sub="entry.reason"
          :cover="entry.work.cover"
          :ratio="kind === 'galgame' ? '3/4' : '2/3'"
          plain-sub
        />
      </template>
    </Grid>
    <StreamTail
      :loading="loading"
      :failed="failed"
      :done="done"
      :has-items="entries.length > 0"
      root-margin="800px"
      @load="load"
    />
  </Stack>
</template>

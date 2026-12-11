<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'
  import type { gameRating } from '~/features/entry/rating'

  defineOptions({ name: 'GalgameRail' })
  defineProps<{
    galgameId: number
    rating: ReturnType<typeof gameRating>
    downloads: number
    fills: GalgamePageData['rail']
  }>()
</script>

<template>
  <Stack gap="lg" class="hidden lg:sticky lg:top-(--sticky-top) lg:flex">
    <EntryRatingCard :rating="rating" plain />
    <GalgameResources :galgame-id="galgameId" :count="downloads" />
    <PromotionRailCard v-if="fills[0]" :fill="fills[0]" data-promo-slot="GALGAME_DETAIL_RAIL" />
  </Stack>
</template>

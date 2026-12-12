<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'
  import type { gameRating } from '~/features/entry/rating'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'

  defineOptions({ name: 'GalgameRail' })
  const props = defineProps<{
    galgameId: number
    rating: ReturnType<typeof gameRating>
    downloads: number
    placement: GalgamePageData['rail']
  }>()

  const root = useTemplateRef<ComponentPublicInstance>('root')
  usePromoView(root, () => (props.placement.fills[0] ? null : props.placement.token), {
    edge: 'bottom',
  })
</script>

<template>
  <Stack ref="root" gap="lg" class="hidden lg:sticky lg:top-(--sticky-top) lg:flex">
    <EntryRatingCard :rating="rating" plain />
    <GalgameResources :galgame-id="galgameId" :count="downloads" />
    <PromotionRailCard
      v-if="placement.fills[0]"
      :fill="placement.fills[0]"
      :spot="placement.token"
      data-promo-slot="GALGAME_DETAIL_RAIL"
    />
  </Stack>
</template>

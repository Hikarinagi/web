<script setup lang="ts" generic="T extends { id: number }">
  import { Grid, Stack } from '@hina-ui/vue'
  import { PROMO_SLOTS } from '@hikarinagi/shared'
  import type { ComponentPublicInstance } from 'vue'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { fillAt, type PromoFill } from '~/features/promotion/placement'
  import {
    knownVisitor,
    markRecommended,
    recentWorks,
    visitorId,
  } from '~/features/recommend/session'
  import type { RecommendKind } from '~/features/recommend/session'
  import type { HikariImageSource } from '~/utils/media/image'

  type RecommendPath = '/api/v3/galgames/{id}/recommendations'

  defineOptions({ name: 'EntryRecommend' })
  const props = defineProps<{
    kind: RecommendKind
    resource: 'galgames' | 'light-novels' | 'mangas'
    workId: number
    exclude: number[]
    ratio: '2/3' | '3/4'
    titleOf: (item: T) => string
    subOf: (item: T) => string
    coverOf: (item: T) => HikariImageSource
  }>()
  const shown = defineModel<boolean>('shown', { default: false })
  const { t } = useLocaleText()

  const key = `recommend:${props.resource}:${props.workId}`
  const items = useState<T[]>(`${key}:items`, () => [])
  const cursor = useState<number | null>(`${key}:cursor`, () => 0)
  const loading = useState(`${key}:loading`, () => false)
  const failed = useState(`${key}:failed`, () => false)
  const slot = `${props.kind.toUpperCase() as Uppercase<RecommendKind>}_DETAIL_FEED` as const
  const fills = useState<PromoFill[]>(`${key}:fills`, () => [])
  const token = useState<string | null>(`${key}:token`, () => null)
  const ends = useState<number[]>(`${key}:ends`, () => [])
  const preview = usePromoPreview()
  const every = preview.value ? 1 : PROMO_SLOTS[slot].every
  const entries = computed(() => {
    const batches = new Map(ends.value.map((end, index) => [end, index + 1]))
    return items.value.flatMap((item, index) => {
      const batch = batches.get(index + 1) ?? 0
      const fill = fillAt(batch, fills.value, every)
      const card = {
        key: `work-${item.id}`,
        item,
        spot: index + 1 === ends.value[every - 1] && !fills.value.length,
      }
      return fill ? [card, { key: `fill-${index}`, fill, spot: batch === every }] : [card]
    })
  })
  const spot = useTemplateRef<ComponentPublicInstance[]>('spot')
  usePromoView(
    () => spot.value?.[0],
    () => (fills.value.length ? null : token.value),
    { edge: 'bottom' },
  )

  async function place() {
    const placements = await hikariRequest('/api/v3/promotions/placements', {
      query: {
        slots: [slot],
        visitor: knownVisitor(),
        ...(preview.value ? { preview: preview.value } : {}),
      },
      toast: false,
    }).catch(() => [])
    fills.value = placements[0]?.fills ?? []
    token.value = placements[0]?.token ?? null
  }

  async function load() {
    if (loading.value || cursor.value === null) return
    loading.value = true
    failed.value = false
    try {
      const page = (await hikariRequest<RecommendPath, 'get'>(
        `/api/v3/${props.resource}/{id}/recommendations` as RecommendPath,
        {
          method: 'get',
          path: { id: props.workId },
          query: {
            cursor: cursor.value,
            visitor: visitorId(),
            recent: recentWorks(props.kind, props.workId),
            exclude: props.exclude,
          },
          toast: false,
        },
      )) as unknown as { items: T[]; next_cursor: number | null }
      if (!items.value.length && page.items.length) void place()
      items.value = [...items.value, ...page.items]
      ends.value = [...ends.value, items.value.length]
      cursor.value = page.next_cursor
      shown.value = items.value.length > 0
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    shown.value = items.value.length > 0
    if (!items.value.length) void load()
  })
</script>

<template>
  <Stack
    v-if="items.length"
    gap="md"
    class="mx-auto w-full max-w-(--entry-container) px-4 pb-16 lg:px-6"
  >
    <EntrySectionHead id="recommend" :title="t('entry.recommend.title')" />
    <Grid :cols="3" class="gap-x-4 gap-y-7 sm:grid-cols-4 lg:grid-cols-6">
      <template v-for="entry in entries" :key="entry.key">
        <Stack v-if="'fill' in entry" gap="none" class="col-span-full" :data-promo-slot="slot">
          <PromotionBanner :fill="entry.fill" :spot="entry.spot ? token : null" />
        </Stack>
        <BrowseWorkCard
          v-else
          :ref="entry.spot ? 'spot' : undefined"
          :to="`/${resource}/${entry.item.id}`"
          :title="titleOf(entry.item)"
          :sub="subOf(entry.item)"
          :cover="coverOf(entry.item)"
          :ratio="ratio"
          plain-sub
          @click="markRecommended(kind, entry.item.id)"
        />
      </template>
    </Grid>
    <StreamTail
      :loading="loading"
      :failed="failed"
      :done="cursor === null"
      :has-items="false"
      @load="load"
    />
  </Stack>
</template>

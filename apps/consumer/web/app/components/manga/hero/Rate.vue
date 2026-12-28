<script setup lang="ts">
  import type { MangaRate } from '~/features/manga/rate'
  import { useMangaRate } from '~/features/manga/useMangaRate'

  defineOptions({ name: 'MangaHeroRate', inheritAttrs: false })

  const props = defineProps<{ mangaId: number; title: string; myRate: MangaRate | null }>()

  const { rate, score, upsert, remove } = useMangaRate(props.mangaId, props.myRate)
  const open = ref(false)
</script>

<template>
  <RateStatsMyRateButton :score="score" @click="open = true" />
  <MangaRateDialog
    v-model:visible="open"
    :rate="rate"
    :work-title="title"
    :upsert="upsert"
    :remove="remove"
  />
</template>

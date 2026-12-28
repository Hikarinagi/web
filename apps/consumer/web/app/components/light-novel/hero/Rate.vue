<script setup lang="ts">
  import type { LightNovelRate } from '~/features/light-novel/rate'
  import { useLightNovelRate } from '~/features/light-novel/useLightNovelRate'

  defineOptions({ name: 'LightNovelHeroRate', inheritAttrs: false })

  const props = defineProps<{
    lightNovelId: number
    title: string
    myRate: LightNovelRate | null
  }>()

  const { rate, score, upsert, remove } = useLightNovelRate(props.lightNovelId, props.myRate)
  const open = ref(false)
</script>

<template>
  <RateStatsMyRateButton :score="score" @click="open = true" />
  <LightNovelRateDialog
    v-model:visible="open"
    :light-novel-id="lightNovelId"
    :rate="rate"
    :work-title="title"
    :upsert="upsert"
    :remove="remove"
  />
</template>

<script setup lang="ts">
  import { Pencil, Star } from '@lucide/vue'

  defineOptions({ name: 'RateStatsMyRateButton' })
  defineProps<{ score: number | null }>()

  const { t } = useLocaleText()
</script>

<template>
  <Button login-required variant="outline" tone="neutral" class="w-full">
    <template #icon>
      <Star :class="score != null ? 'fill-current text-warning' : ''" />
    </template>
    <template v-if="score != null">{{
      t('rate.stats.mine', { score: score.toFixed(1) })
    }}</template>
    <template v-else>{{ t('rate.stats.rate') }}</template>
    <template v-if="score != null" #trailing>
      <Pencil class="text-muted" />
    </template>
  </Button>
</template>

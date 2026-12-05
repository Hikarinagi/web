<script setup lang="ts">
  import { Divider, Inline, Text } from '@hina-ui/vue'
  import { ArrowUpDown } from '@lucide/vue'
  import type { LightNovelRateStatus } from '~/features/light-novel/rate'
  import { REVIEW_STATUS_ORDER } from '~/features/rate/status'

  defineOptions({ name: 'LightNovelRatesFilters' })
  const sort = defineModel<'new' | 'hot'>('sort', { required: true })
  const status = defineModel<LightNovelRateStatus | null>('status', { required: true })
  const score = defineModel<number | null>('score', { required: true })
  const spoiler = defineModel<'only' | 'hide' | null>('spoiler', { required: true })
  const hasDimensions = defineModel<boolean>('hasDimensions', { required: true })
  defineProps<{ total: number }>()

  const { t } = useLocaleText()
  const SORT_OPTIONS = [
    { label: t('common.recommended'), value: 'hot' as const },
    { label: t('common.latest'), value: 'new' as const },
  ]
  const STATUS_OPTIONS = [
    { label: t('common.all'), value: null },
    ...REVIEW_STATUS_ORDER.map(s => ({ label: codeText('lightNovelRateStatus', s), value: s })),
  ]
  const SCORE_OPTIONS = [
    { label: t('common.all'), value: null },
    ...Array.from({ length: 10 }, (_, i) => ({
      label: t('common.rate.score', { score: 10 - i }),
      value: 10 - i,
    })),
  ]
  const SPOILER_OPTIONS = [
    { label: t('common.all'), value: null },
    { label: t('common.rate.spoilerOnly'), value: 'only' as const },
    { label: t('common.rate.spoilerHide'), value: 'hide' as const },
  ]
  const DIMS_OPTIONS = [
    { label: t('common.all'), value: false },
    { label: t('common.rate.dimensionsOnly'), value: true },
  ]
</script>

<template>
  <Inline gap="sm" align="center">
    <FilterSelect
      v-model="sort"
      :options="SORT_OPTIONS"
      :placeholder="t('common.recommended')"
      :icon="ArrowUpDown"
    />
    <Divider orientation="vertical" class="h-5" />
    <FilterSelect
      v-model="status"
      :options="STATUS_OPTIONS"
      :placeholder="t('common.rate.allStatus')"
    />
    <FilterSelect v-model="score" :options="SCORE_OPTIONS" :placeholder="t('common.rate.all')" />
    <FilterSelect
      v-model="spoiler"
      :options="SPOILER_OPTIONS"
      :placeholder="t('common.rate.spoiler')"
    />
    <FilterSelect
      v-model="hasDimensions"
      :options="DIMS_OPTIONS"
      :placeholder="t('common.rate.dimensions')"
    />
    <Text as="span" size="xs" tone="faint" class="ms-auto">
      {{ t('common.rate.count', { total }) }}
    </Text>
  </Inline>
</template>

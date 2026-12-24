<script setup lang="ts">
  import { Empty, Heading, Inline, SegmentedControl, Stack, Text } from '@hina-ui/vue'
  import { rangeText } from '~/features/ranking/range'
  import {
    RANKING_MEDIUMS,
    RANKING_PERIODS,
    rankingRoute,
    type RankingMedium,
    type RankingPeriod,
  } from '~/features/ranking/ranking'

  defineOptions({ name: 'RankingShell' })
  const props = defineProps<{
    medium: RankingMedium
    period: RankingPeriod
    from: string
    to: string
    count: number
    pending?: boolean
  }>()
  const emit = defineEmits<{ update: [period: RankingPeriod] }>()

  const { t } = useLocaleText()
  const mediums = RANKING_MEDIUMS.map(option => ({ value: option.value, label: t(option.label) }))
  const periods = RANKING_PERIODS.map(option => ({ value: option.value, label: t(option.label) }))

  function change(value: string | number | undefined) {
    const next = RANKING_PERIODS.find(option => option.value === value)
    if (next) emit('update', next.value)
  }

  function turn(value: string | number | undefined) {
    const next = RANKING_MEDIUMS.find(option => option.value === value)
    if (next && next.value !== props.medium) void navigateTo(rankingRoute(next.value, props.period))
  }
</script>

<template>
  <Stack
    gap="lg"
    class="mx-auto w-full max-w-(--ranking-container) px-4 pt-6 pb-16 max-lg:pt-(--section-page-top) lg:px-6"
  >
    <Inline
      gap="md"
      align="end"
      justify="between"
      :wrap="false"
      class="max-md:flex-col max-md:items-stretch"
    >
      <Heading :level="1" class="w-(--ranking-logo) max-w-full shrink-0">
        <RankingLogo :medium="medium" :period="period" />
      </Heading>
      <Stack gap="sm" class="items-end max-md:items-stretch">
        <Inline gap="xs" align="center" :wrap="false">
          <Text size="sm" tone="muted" class="tabular-nums">{{ rangeText(from, to) }}</Text>
          <Question :title="t('ranking.rules.title')" :aria-label="t('ranking.rules.label')">
            {{ t('ranking.rules.body') }}
          </Question>
        </Inline>
        <Inline gap="sm" :wrap="false">
          <SegmentedControl
            :model-value="medium"
            :options="mediums"
            :aria-label="t('ranking.medium')"
            @update:model-value="turn"
          />
          <SegmentedControl
            :model-value="period"
            :options="periods"
            :aria-label="t('ranking.periodLabel')"
            @update:model-value="change"
          />
        </Inline>
      </Stack>
    </Inline>
    <Stack gap="none" class="relative gap-3">
      <Empty v-if="!count" :title="t('ranking.empty')" />
      <slot v-else />
      <LoadingOverlay :visible="pending" />
    </Stack>
  </Stack>
</template>

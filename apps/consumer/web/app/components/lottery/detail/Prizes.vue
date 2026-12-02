<script setup lang="ts">
  import { DataList, Heading, Inline, Stack, Text } from '@hina-ui/vue'
  import type { BackendLotteryPrize } from '~/features/lottery/lottery'

  const props = defineProps<{ prizes: BackendLotteryPrize[] }>()

  const { t } = useLocaleText()
  const total = computed(() => props.prizes.reduce((sum, item) => sum + item.quantity, 0))

  function detail(prize: BackendLotteryPrize) {
    const delivery = t(`lottery.prize.delivery.${prize.kind}`)
    if (prize.value === null) return delivery
    return t('lottery.prize.worth', { value: prize.value, delivery })
  }
</script>

<template>
  <Stack as="section" gap="xs">
    <Inline align="baseline" justify="between">
      <Heading :level="3" size="sm">{{ t('lottery.prize.heading') }}</Heading>
      <Text v-if="prizes.length > 1" as="span" size="sm" tone="muted">
        {{ t('lottery.prize.total', { total }) }}
      </Text>
    </Inline>
    <DataList
      :items="prizes"
      item-key="id"
      item-title="name"
      size="sm"
      :min-height="0"
      :label="t('lottery.prize.heading')"
    >
      <template #media="{ item }">
        <LotteryPrizeImage :prize="item" class="size-full rounded-none" />
      </template>
      <template #description="{ item }">
        {{ t('lottery.prize.line', { tier: item.tier, quantity: item.quantity }) }}
      </template>
      <template #meta="{ item }">
        <Stack gap="none" class="gap-0.5">
          <Text as="span" size="xs" tone="muted">{{ detail(item) }}</Text>
          <Text v-if="item.note" as="span" size="xs" tone="muted">{{ item.note }}</Text>
        </Stack>
      </template>
    </DataList>
  </Stack>
</template>

<script setup lang="ts">
  import { Text, Time } from '@hina-ui/vue'
  import { exclusionReason } from '~/features/lottery/labels'
  import type { BackendLottery, BackendLotteryPrize } from '~/features/lottery/lottery'

  defineOptions({ name: 'LotteryCardStatus' })

  const props = defineProps<{
    lottery: BackendLottery
    prize: BackendLotteryPrize | null
    ineligible: string
  }>()

  const { t } = useLocaleText()
  const result = computed(() => props.lottery.viewer.result)
  const reason = computed(() =>
    result.value?.exclusion ? exclusionReason(props.lottery, result.value.exclusion) : '',
  )
</script>

<template>
  <Text v-if="prize" as="p" size="sm" tone="accent" weight="medium" truncate class="m-0!">
    {{ t('lottery.result.wonTier', { tier: prize.tier }) }}
  </Text>
  <Text v-else-if="result?.kind === 'STANDBY'" as="p" size="sm" tone="muted" truncate class="m-0!">
    {{ t('lottery.result.standby', { rank: result.standby_rank }) }}
  </Text>
  <Text
    v-else-if="result?.kind === 'EXCLUDED'"
    as="p"
    size="sm"
    tone="warning"
    truncate
    class="m-0!"
  >
    {{ t('lottery.result.excludedReason', { reason }) }}
  </Text>
  <Text v-else-if="result?.kind === 'REVOKED'" as="p" size="sm" tone="danger" truncate class="m-0!">
    {{
      result.revoke_note
        ? t('lottery.result.revokedNote', { note: result.revoke_note })
        : t('lottery.result.revoked')
    }}
  </Text>
  <Text v-else-if="result?.kind === 'LOST'" as="p" size="sm" tone="muted" truncate class="m-0!">
    {{ t('lottery.result.lost') }}
  </Text>
  <Text
    v-else-if="lottery.phase === 'CANCELLED'"
    as="p"
    size="sm"
    tone="danger"
    truncate
    class="m-0!"
  >
    {{ t('lottery.card.cancelled', { reason: lottery.cancel_reason }) }}
  </Text>
  <Text v-else-if="lottery.phase === 'SCHEDULED'" as="p" size="sm" tone="muted" class="m-0!">
    <LocaleMessage keypath="lottery.card.starts">
      <template #time><Time :value="lottery.starts_at" format="relative" /></template>
    </LocaleMessage>
  </Text>
  <Text
    v-else-if="lottery.phase === 'OPEN' && ineligible"
    as="p"
    size="sm"
    tone="muted"
    truncate
    class="m-0!"
  >
    {{ ineligible }}
  </Text>
  <Text v-else-if="lottery.phase === 'OPEN'" as="p" size="sm" tone="muted" truncate class="m-0!">
    <LocaleMessage
      :keypath="lottery.participant_count > 0 ? 'lottery.card.drawsWith' : 'lottery.card.draws'"
      :params="{ count: lottery.participant_count }"
    >
      <template #time><Time :value="lottery.draws_at" format="relative" /></template>
    </LocaleMessage>
  </Text>
  <Text v-else-if="lottery.phase === 'DRAWING'" as="p" size="sm" tone="muted" truncate class="m-0!">
    {{ t('lottery.card.drawing') }}
  </Text>
  <Text v-else as="p" size="sm" tone="muted" truncate class="m-0!">
    {{ t('lottery.phase.announced') }}
  </Text>
</template>

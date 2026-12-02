<script setup lang="ts">
  import { Callout } from '@hina-ui/vue'
  import { exclusionReason } from '~/features/lottery/labels'
  import type { useLotteryEntry } from '~/features/lottery/useLotteryEntry'

  const props = defineProps<{ entry: ReturnType<typeof useLotteryEntry> }>()

  const { t } = useLocaleText()
  const { lottery, result, prize } = props.entry
  const reason = computed(() => {
    const value = lottery.value.viewer.ineligible
    return value && value !== 'STAFF' ? exclusionReason(lottery.value, value) : ''
  })
  const waiting = computed(
    () =>
      lottery.value.viewer.joined &&
      (lottery.value.phase === 'OPEN' || lottery.value.phase === 'DRAWING'),
  )
</script>

<template>
  <LotteryDetailResult v-if="result" :lottery="lottery" :result="result" :prize="prize" />
  <Callout
    v-else-if="lottery.phase === 'CANCELLED'"
    tone="danger"
    :title="t('lottery.viewer.cancelled')"
  >
    {{ t('lottery.viewer.cancelReason', { reason: lottery.cancel_reason }) }}
  </Callout>
  <Callout
    v-else-if="lottery.phase === 'OPEN' && reason"
    tone="warning"
    :title="t('lottery.viewer.ineligible')"
  >
    {{ reason }}
  </Callout>
  <Callout v-else-if="waiting" tone="success" :title="t('lottery.viewer.joined')">
    {{ t('lottery.viewer.notify') }}
  </Callout>
</template>

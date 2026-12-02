<script setup lang="ts">
  import { Button, CopyButton, Inline, Link, Stack, Text, Time } from '@hina-ui/vue'
  import { Download } from '@lucide/vue'
  import type { BackendLottery } from '~/features/lottery/lottery'

  const props = defineProps<{ lottery: BackendLottery }>()

  const { t } = useLocaleText()
  const downloading = ref(false)
  const produced = computed(() => {
    const at = props.lottery.beacon?.at
    return at ? Date.parse(at) <= Date.now() : false
  })
  const values = computed(() => {
    const { beacon } = props.lottery
    if (!beacon) return []
    return [
      { label: t('lottery.fairness.round'), value: String(beacon.round) },
      { label: t('lottery.fairness.randomness'), value: beacon.randomness },
    ].flatMap(item => (item.value ? [{ label: item.label, value: item.value }] : []))
  })

  async function download() {
    downloading.value = true
    try {
      const participants = []
      for (let page = 1; ; page++) {
        const result = await hikariRequest('/api/v3/lotteries/{id}/participants', {
          path: { id: props.lottery.id },
          query: { page, page_size: 100 },
        })
        participants.push(...result.items)
        if (page >= result.meta.total_pages) break
      }
      const blob = new Blob([JSON.stringify(participants, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `lottery-${props.lottery.id}-participants.json`
      anchor.click()
      URL.revokeObjectURL(url)
    } finally {
      downloading.value = false
    }
  }
</script>

<template>
  <Stack gap="md">
    <Text as="p" size="sm" tone="muted" class="m-0! leading-relaxed">
      {{ t('lottery.fairness.method') }}
    </Text>
    <Stack gap="sm">
      <Inline
        v-for="item in values"
        :key="item.label"
        gap="md"
        align="center"
        :wrap="false"
        class="rounded-lg bg-subtle px-3 py-2"
      >
        <Text as="span" size="xs" tone="muted" class="w-14 shrink-0">{{ item.label }}</Text>
        <Text as="span" size="sm" truncate class="min-w-0 flex-1 font-mono">{{ item.value }}</Text>
        <CopyButton :text="item.value" :label="t('lottery.fairness.copy', { label: item.label })" />
      </Inline>
      <Text v-if="lottery.beacon" as="p" size="sm" tone="muted" class="m-0! leading-relaxed">
        <LocaleMessage
          :keypath="produced ? 'lottery.fairness.produced' : 'lottery.fairness.pending'"
        >
          <template #time><Time :value="lottery.beacon.at" /></template>
        </LocaleMessage>
        <Link v-if="produced" :href="lottery.beacon.url" target="_blank" rel="noopener noreferrer">
          {{ t('lottery.fairness.check') }}
        </Link>
      </Text>
    </Stack>
    <Stack v-if="lottery.beacon?.randomness" gap="sm">
      <Text as="p" size="sm" tone="muted" class="m-0! leading-relaxed">
        {{ t('lottery.fairness.verify') }}
      </Text>
      <Button
        size="sm"
        variant="outline"
        tone="neutral"
        class="self-start"
        :loading="downloading"
        @click="download"
      >
        <template #icon><Download /></template>
        {{ t('lottery.fairness.download') }}
      </Button>
    </Stack>
  </Stack>
</template>

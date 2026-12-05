<script setup lang="ts">
  import { Alert, Divider, Inline, LoadingOverlay, Stack, Text } from '@hina-ui/vue'
  import { formatBytes } from '~/features/download/format'
  import type { DownloadQuote } from '~/features/download/types'
  import type { DownloadBlock } from '~/features/download/useDownloadDialog'

  defineOptions({ name: 'DownloadQuote' })

  const props = defineProps<{
    quote: DownloadQuote | null
    quoting: boolean
    blocked: DownloadBlock | null
    unit: string
  }>()

  const { t } = useLocaleText()
  const extra = computed(() =>
    props.quote ? Math.max(0, props.quote.required_cards - props.quote.cards.available) : 0,
  )
  const cost = computed(() => extra.value * (props.quote?.cards.price ?? 0))
  const warning = computed(() => {
    const quote = props.quote
    if (!quote) return null
    const limits = quote.limits
    const remaining = Math.max(0, limits.daily_limit_bytes - limits.daily_used_bytes)
    switch (props.blocked) {
      case 'FILE_TOO_LARGE':
        return t('download.quote.fileTooLarge', {
          limit: formatBytes(limits.file_max_bytes),
          unit: props.unit,
        })
      case 'DAILY_LIMIT':
        return t('download.quote.dailyLimit', {
          required: formatBytes(quote.new_bytes),
          remaining: formatBytes(remaining),
        })
      case 'MEMORY_LIMIT':
        return t('download.quote.memoryLimit', {
          limit: formatBytes(limits.memory_fallback_max_bytes),
        })
      default:
        return null
    }
  })
</script>

<template>
  <Stack gap="sm" class="relative rounded-lg bg-subtle p-4" aria-live="polite">
    <Inline justify="between" align="center" gap="md" :wrap="false">
      <Text size="sm" tone="muted">{{ t('download.quote.files') }}</Text>
      <Text size="sm" class="tabular-nums">
        {{
          quote
            ? t('download.quote.filesValue', {
                count: quote.files.length,
                size: formatBytes(quote.total_bytes),
              })
            : '—'
        }}
      </Text>
    </Inline>
    <Inline justify="between" align="center" gap="md" :wrap="false">
      <Inline gap="xs" align="center" :wrap="false">
        <Text size="sm" tone="muted">{{ t('common.downloadCard') }}</Text>
        <DownloadRules v-if="quote" :status="quote.cards" />
      </Inline>
      <Text size="sm" class="tabular-nums">
        {{ quote ? t('common.cardCount', { count: quote.required_cards }) : '—' }}
      </Text>
    </Inline>
    <Inline justify="between" align="center" gap="md" :wrap="false">
      <Text size="sm" tone="muted">{{ t('download.quote.held') }}</Text>
      <Text size="sm" class="tabular-nums">
        {{ quote ? t('common.cardCount', { count: quote.cards.available }) : '—' }}
      </Text>
    </Inline>
    <template v-if="extra">
      <Divider />
      <Inline justify="between" align="center" gap="md" :wrap="false">
        <Text size="sm" tone="muted">{{ t('download.quote.purchase') }}</Text>
        <Inline gap="md" align="center" :wrap="false">
          <Text size="sm" weight="medium" class="tabular-nums">
            {{ t('common.cardCount', { count: extra }) }}
          </Text>
          <Inline as="span" gap="xs" align="center" :wrap="false">
            <HikariPoint class="size-3.5" aria-hidden="true" />
            <Text as="span" size="sm" weight="medium" class="tabular-nums">{{ cost }}</Text>
          </Inline>
        </Inline>
      </Inline>
    </template>
    <Alert :open="!!warning" tone="warning" :closable="false">{{ warning }}</Alert>
    <LoadingOverlay :visible="quoting" size="sm" />
  </Stack>
</template>

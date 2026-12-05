<script setup lang="ts">
  import { Indicator, Inline, Stack, Text } from '@hina-ui/vue'
  import type { CheckInStatus } from '~/features/checkin/checkin'

  defineOptions({ name: 'CheckinMakeUpBar' })

  const props = defineProps<{ status: CheckInStatus | null }>()
  const { t } = useLocaleText()
  const makeUp = computed(() => props.status?.make_up ?? null)
</script>

<template>
  <Stack gap="sm">
    <Inline gap="md" class="gap-y-1">
      <Inline gap="xs" as="span">
        <Indicator class="size-3 bg-accent/20" />
        <Text as="span" size="xs" tone="muted">{{ t('checkin.legend.signed') }}</Text>
      </Inline>
      <Inline gap="xs" as="span">
        <Indicator class="size-3 bg-warning/30" />
        <Text as="span" size="xs" tone="muted">{{ t('checkin.makeUp.action') }}</Text>
      </Inline>
      <Inline gap="xs" as="span">
        <Indicator class="size-3 border border-dashed border-line-strong bg-transparent" />
        <Text as="span" size="xs" tone="muted">{{ t('checkin.legend.missed') }}</Text>
      </Inline>
    </Inline>

    <Stack v-if="makeUp" gap="none" class="divide-y divide-line rounded-lg bg-subtle px-4">
      <Inline justify="between" class="py-2.5">
        <Text as="span" size="sm">
          {{ t('checkin.makeUp.used', { used: makeUp.used, limit: makeUp.limit }) }}
        </Text>
        <Text
          v-if="makeUp.remaining > 0"
          as="span"
          size="sm"
          tone="muted"
          class="inline-flex items-center gap-1"
        >
          {{ t('checkin.makeUp.nextCost', { cost: makeUp.next_cost }) }}
          <HikariPoint class="size-3.5" aria-hidden="true" />
        </Text>
        <Text v-else as="span" size="sm" tone="muted">{{ t('checkin.makeUp.exhausted') }}</Text>
      </Inline>
      <Inline justify="between" class="py-2.5">
        <Inline gap="xs" as="span">
          <MakeUpCard class="h-5" aria-hidden="true" />
          <Text as="span" size="sm">
            {{ t('checkin.makeUp.cards', { count: makeUp.card.available }) }}
          </Text>
        </Inline>
        <Text as="span" size="sm" tone="muted" class="inline-flex items-center gap-1">
          {{
            t('common.purchasedThisMonth', {
              purchased: makeUp.card.purchased,
              limit: makeUp.card.purchase_limit,
            })
          }}
        </Text>
      </Inline>
    </Stack>

    <Text v-if="makeUp" size="xs" tone="muted">
      {{ t('checkin.makeUp.hint', { days: makeUp.window_days }) }}
    </Text>
  </Stack>
</template>

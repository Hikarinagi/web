<script setup lang="ts">
  import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    DisclosureIcon,
    Heading,
    Stack,
    Text,
    Time,
  } from '@hina-ui/vue'
  import { conditionLabel } from '~/features/lottery/labels'
  import type { BackendLottery } from '~/features/lottery/lottery'

  defineProps<{ lottery: BackendLottery }>()

  const { t } = useLocaleText()
</script>

<template>
  <Collapsible>
    <Stack gap="md" align="start">
      <CollapsibleTrigger as-child>
        <Button variant="link" size="sm" tone="neutral">
          <template #trailing><DisclosureIcon /></template>
          {{ t('lottery.rules.title') }}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent class="w-full">
        <Stack gap="lg">
          <Stack gap="xs">
            <Heading :level="3" size="sm">{{ t('lottery.rules.conditions') }}</Heading>
            <Text
              v-for="(item, index) in lottery.conditions"
              :key="item.kind"
              as="p"
              size="sm"
              class="m-0!"
            >
              {{ index + 1 }}. {{ conditionLabel(lottery, item.kind) }}
            </Text>
            <Text as="p" size="sm" tone="muted" class="m-0! leading-relaxed">
              {{
                lottery.min_account_days > 0
                  ? t('lottery.rules.limitsWithAge', { days: lottery.min_account_days })
                  : t('lottery.rules.limits')
              }}
            </Text>
          </Stack>
          <Stack gap="xs">
            <Heading :level="3" size="sm">{{ t('lottery.rules.time') }}</Heading>
            <LotteryDetailSchedule :lottery="lottery" />
          </Stack>
          <Stack gap="xs">
            <Heading :level="3" size="sm">{{ t('lottery.rules.claim') }}</Heading>
            <Text as="p" size="sm" tone="muted" class="m-0! leading-relaxed">
              {{ t('lottery.rules.delivery', { days: lottery.claim_days }) }}
            </Text>
            <Text
              v-if="lottery.standby_count > 0"
              as="p"
              size="sm"
              tone="muted"
              class="m-0! leading-relaxed"
            >
              {{
                lottery.refill
                  ? t('lottery.rules.standbyRefill', { count: lottery.standby_count })
                  : t('lottery.rules.standby', { count: lottery.standby_count })
              }}
            </Text>
          </Stack>
          <Stack gap="xs">
            <Heading :level="3" size="sm">{{ t('lottery.rules.method') }}</Heading>
            <LotteryDetailFairness :lottery="lottery" />
          </Stack>
          <Stack gap="xs">
            <Heading :level="3" size="sm">{{ t('lottery.rules.contact') }}</Heading>
            <Text as="p" size="sm" tone="muted" class="m-0!">{{ lottery.contact }}</Text>
          </Stack>
          <Text as="p" size="xs" tone="faint" class="m-0!">
            <LocaleMessage keypath="lottery.rules.locked">
              <template #time><Time :value="lottery.published_at" /></template>
            </LocaleMessage>
          </Text>
        </Stack>
      </CollapsibleContent>
    </Stack>
  </Collapsible>
</template>

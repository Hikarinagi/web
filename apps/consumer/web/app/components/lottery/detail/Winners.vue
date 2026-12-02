<script setup lang="ts">
  import { Heading, Inline, Stack, Text } from '@hina-ui/vue'
  import type { BackendLotteryWinnerGroup } from '~/features/lottery/lottery'

  const props = defineProps<{ winners: BackendLotteryWinnerGroup[]; refill: boolean }>()

  const { t } = useLocaleText()
  const total = computed(() => props.winners.reduce((sum, group) => sum + group.users.length, 0))
</script>

<template>
  <Stack as="section" gap="sm">
    <Inline align="baseline" justify="between">
      <Heading :level="3" size="sm">{{ t('lottery.winners.title') }}</Heading>
      <Text as="span" size="sm" tone="muted">{{ t('lottery.winners.count', { total }) }}</Text>
    </Inline>
    <Stack gap="lg">
      <Stack v-for="group in winners" :key="group.prize_id" gap="sm">
        <Text as="span" size="sm" weight="semibold">{{ group.tier }}</Text>
        <Inline v-if="group.users.length" gap="none" class="gap-x-5 gap-y-2.5">
          <Inline
            v-for="user in group.users"
            :key="user.id"
            gap="sm"
            align="center"
            :wrap="false"
            class="min-w-0"
          >
            <Avatar :user="user" card class="size-6! shrink-0" />
            <UserName :user="user" :handle="false" class="text-sm" />
          </Inline>
        </Inline>
        <Text v-else as="span" size="sm" tone="faint">{{ t('lottery.winners.none') }}</Text>
      </Stack>
      <Text v-if="refill" as="p" size="xs" tone="faint" class="m-0!">
        {{ t('lottery.winners.refill') }}
      </Text>
    </Stack>
  </Stack>
</template>

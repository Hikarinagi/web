<script setup lang="ts">
  import { Card, CardLink, Divider, Inline, Spinner, Stack, Text } from '@hina-ui/vue'
  import { Check, ChevronRight } from '@lucide/vue'
  import { prizeSummary } from '~/features/lottery/labels'
  import type { BackendLottery } from '~/features/lottery/lottery'
  import { useLotteryEntry } from '~/features/lottery/useLotteryEntry'

  defineOptions({ name: 'LotteryCard' })

  const props = defineProps<{ initial: BackendLottery }>()

  const { t } = useLocaleText()
  const entry = useLotteryEntry(() => props.initial)
  const {
    lottery,
    ineligible,
    joinable,
    result,
    prize,
    action,
    opening,
    claimOpen,
    joining,
    show,
    join,
    refresh,
  } = entry

  const lead = computed(() => lottery.value.prizes[0] ?? null)
  const summary = computed(() => prizeSummary(lottery.value.prizes))
  const joined = computed(
    () =>
      lottery.value.viewer.joined &&
      (lottery.value.phase === 'OPEN' || lottery.value.phase === 'DRAWING'),
  )
</script>

<template>
  <Card :padded="false" class="rounded-xl [text-spacing-trim:trim-start]">
    <Inline gap="none" align="center" :wrap="false" class="gap-3 p-3">
      <LotteryPrizeImage v-if="lead" :prize="lead" class="size-14" />
      <Stack gap="none" class="min-w-0 flex-1 gap-1">
        <Text as="p" weight="semibold" class="m-0!">
          <CardLink
            as="button"
            type="button"
            class="block w-full truncate text-start"
            :aria-label="t('lottery.view', { title: lottery.title })"
            :aria-busy="opening"
            :disabled="opening"
            @click="show"
          >
            {{ lottery.title }}
          </CardLink>
        </Text>
        <Text v-if="summary" as="p" size="sm" tone="muted" truncate class="m-0!">
          {{ summary }}
        </Text>
      </Stack>
    </Inline>

    <Divider />

    <Inline
      gap="none"
      align="center"
      justify="between"
      :wrap="false"
      class="min-h-12 gap-3 py-2 pr-2 pl-3"
    >
      <Stack gap="none" class="min-w-0">
        <LotteryCardStatus :lottery="lottery" :prize="prize" :ineligible="ineligible" />
      </Stack>
      <Inline gap="none" align="center" :wrap="false" class="shrink-0">
        <Spinner v-if="opening" size="sm" class="mx-2" />
        <Button
          v-else-if="action"
          size="sm"
          :variant="result?.status === 'PENDING' ? 'solid' : 'soft'"
          :tone="result?.status === 'PENDING' ? 'accent' : 'neutral'"
          @click="claimOpen = true"
        >
          {{ t(`lottery.action.${action}`) }}
        </Button>
        <Button v-else-if="joinable" size="sm" login-required :loading="joining" @click="join">
          {{ t('lottery.joinTitle') }}
        </Button>
        <Inline v-else-if="joined" gap="none" align="center" class="gap-1 px-1">
          <Check class="size-4 text-success-text" />
          <Text as="span" size="sm" weight="medium" tone="success">{{ t('lottery.joined') }}</Text>
        </Inline>
        <ChevronRight v-else class="pointer-events-none size-4 text-faint" />
      </Inline>
    </Inline>

    <LotteryDetails :entry="entry" />
    <LotteryCodeDialog
      v-if="prize?.kind === 'CODE' && result?.winner_id"
      v-model:open="claimOpen"
      :winner-id="result.winner_id"
      :prize="prize"
      @claimed="refresh"
    />
    <LotteryAccountDialog
      v-else-if="prize?.kind === 'ACCOUNT' && result?.winner_id"
      v-model:open="claimOpen"
      :winner-id="result.winner_id"
      :prize="prize"
      :initial="result.account"
      @submitted="refresh"
    />
  </Card>
</template>

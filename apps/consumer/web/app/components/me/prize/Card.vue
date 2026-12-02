<script setup lang="ts">
  import { Card, Divider, Inline, Stack, Text, Time } from '@hina-ui/vue'
  import { claimAction } from '~/features/lottery/claim'
  import { lotteryHome } from '~/features/lottery/labels'
  import { cn } from '~/utils/cn'
  import type { PrizesPageData } from '~~/server/api/pages/me/prizes.get'

  const props = defineProps<{ item: PrizesPageData['list']['items'][number] }>()
  defineEmits<{ changed: [] }>()

  const { t } = useLocaleText()
  const claimOpen = ref(false)
  const kind = computed(() => props.item.prize.kind)
  const waiting = computed(() => props.item.status === 'PENDING')
  const action = computed(() => claimAction(kind.value, props.item.status, props.item.claim_by))
  const home = computed(() => lotteryHome(props.item.lottery))
</script>

<template>
  <Card
    :padded="false"
    :class="
      cn(
        'relative rounded-xl [text-spacing-trim:trim-start]',
        home && 'hn-state-layer hn-interactive hn-press-none',
      )
    "
  >
    <NuxtLink
      v-if="home"
      :to="home.href"
      class="absolute inset-0 rounded-xl"
      :aria-label="t('lottery.prize.home', { title: item.lottery.title, home: home.noun })"
    />

    <Inline gap="none" align="center" :wrap="false" class="gap-3 p-3">
      <LotteryPrizeImage :prize="item.prize" class="size-14" />
      <Stack gap="none" class="min-w-0 flex-1 gap-1">
        <Text as="p" weight="semibold" truncate class="m-0!">{{ item.prize.name }}</Text>
        <Text as="p" size="sm" tone="muted" truncate class="m-0!">
          {{ t('lottery.prize.from', { lottery: item.lottery.title, tier: item.prize.tier }) }}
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
        <Text v-if="waiting && item.claim_by" as="p" size="sm" tone="warning" class="m-0!">
          <LocaleMessage keypath="lottery.status.claimBy">
            <template #time><Time :value="item.claim_by" /></template>
          </LocaleMessage>
        </Text>
        <Text
          v-else-if="item.status === 'SUBMITTED'"
          as="p"
          size="sm"
          tone="muted"
          truncate
          class="m-0!"
        >
          {{ t('lottery.status.submitted', { account: item.account }) }}
        </Text>
        <Text
          v-else-if="item.status === 'DONE' && kind === 'ACCOUNT'"
          as="p"
          size="sm"
          tone="success"
          truncate
          class="m-0!"
        >
          {{ t('lottery.status.delivered', { account: item.account }) }}
        </Text>
        <Text
          v-else-if="item.status === 'DONE' && kind === 'CODE'"
          as="p"
          size="sm"
          tone="success"
          class="m-0!"
        >
          {{ t('lottery.status.claimed') }}
        </Text>
        <Text v-else-if="item.status === 'DONE'" as="p" size="sm" tone="success" class="m-0!">
          {{ t('lottery.status.credited') }}
        </Text>
        <Text v-else-if="item.status === 'FORFEITED'" as="p" size="sm" tone="faint" class="m-0!">
          {{ t('lottery.status.forfeited') }}
        </Text>
        <Text
          v-else-if="item.status === 'REVOKED'"
          as="p"
          size="sm"
          tone="danger"
          truncate
          class="m-0!"
        >
          {{
            item.revoke_note
              ? t('lottery.result.revokedNote', { note: item.revoke_note })
              : t('lottery.result.revoked')
          }}
        </Text>
      </Stack>
      <Button
        v-if="action"
        size="sm"
        class="relative z-1 shrink-0"
        :variant="waiting ? 'solid' : 'soft'"
        :tone="waiting ? 'accent' : 'neutral'"
        @click="claimOpen = true"
      >
        {{ t(`lottery.action.${action}`) }}
      </Button>
    </Inline>

    <LotteryCodeDialog
      v-if="kind === 'CODE'"
      v-model:open="claimOpen"
      :winner-id="item.id"
      :prize="item.prize"
      @claimed="$emit('changed')"
    />
    <LotteryAccountDialog
      v-else-if="kind === 'ACCOUNT'"
      v-model:open="claimOpen"
      :winner-id="item.id"
      :prize="item.prize"
      :initial="item.account"
      @submitted="$emit('changed')"
    />
  </Card>
</template>

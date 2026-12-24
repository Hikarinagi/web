<script setup lang="ts">
  import { Button as HnButton, IconButton, Inline, Link, Panel, Stack, Text } from '@hina-ui/vue'
  import { CalendarDays } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { CheckInStatus } from '~/features/checkin/checkin'
  import { rewardHint } from '~/features/checkin/reward'

  defineOptions({ name: 'CheckinCard' })

  const props = defineProps<{ initial: CheckInStatus }>()

  const { t } = useLocaleText()
  const checkin = useCheckin()
  const status = computed(() => checkin.status.value ?? props.initial)
  const title = computed(() =>
    status.value.streak > 0 && status.value.earning !== 'RESTRICTED'
      ? t('checkin.card.streak', { days: status.value.streak })
      : t('checkin.points.daily'),
  )
</script>

<template>
  <Panel v-if="status.earning === 'RESTRICTED'" :title="title">
    <Stack gap="sm">
      <Text size="sm" tone="muted">{{ t('checkin.card.restricted') }}</Text>
      <Link :as="NuxtLink" to="/setting/enforcement" class="self-start text-sm">
        {{ t('checkin.card.reason') }}
      </Link>
    </Stack>
  </Panel>

  <Panel v-else :title="title">
    <template #actions>
      <IconButton
        :label="t('layout.userMenu.checkinCalendar')"
        variant="ghost"
        tone="neutral"
        size="sm"
        edge="end"
        @click="checkin.open()"
      >
        <CalendarDays />
      </IconButton>
    </template>

    <Stack gap="lg">
      <CheckinWeek :status="status" />
      <Inline justify="between" align="center" :wrap="false" gap="md">
        <Text size="xs" tone="muted" class="text-pretty">{{ rewardHint(status) }}</Text>
        <Text v-if="status.checked_in_today" size="sm" tone="muted" class="shrink-0 leading-8">
          {{ t('checkin.streak.checkedIn') }}
        </Text>
        <HnButton
          v-else
          size="sm"
          class="shrink-0"
          :loading="checkin.checking.value"
          @click="checkin.checkIn()"
        >
          {{ t('layout.userMenu.checkin') }}
        </HnButton>
      </Inline>
    </Stack>
  </Panel>
</template>

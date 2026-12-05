<script setup lang="ts">
  import { Button, Grid, Inline, Stack, Text } from '@hina-ui/vue'
  import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue'
  import { buildCells } from '~/features/checkin/calendar'
  import type { CheckInRecord, CheckInStatus } from '~/features/checkin/checkin'
  import { monthOf, pad2 } from '~/features/checkin/checkin'

  defineOptions({ name: 'CheckinCalendar' })

  const props = defineProps<{
    records: CheckInRecord[]
    status: CheckInStatus | null
    month: string
    recordsMonth: string
    loading: boolean
  }>()
  const emit = defineEmits<{
    changeMonth: [string]
    makeUp: [string, 'points' | 'card']
    purchase: [string]
  }>()

  const { t } = useLocaleText()
  const now = new Date()
  const currentMonth = monthOf(now)

  const WEEKDAYS = [
    t('common.weekdayShort.mon'),
    t('common.weekdayShort.tue'),
    t('common.weekdayShort.wed'),
    t('common.weekdayShort.thu'),
    t('common.weekdayShort.fri'),
    t('common.weekdayShort.sat'),
    t('common.weekdayShort.sun'),
  ]

  const view = computed(() => {
    const [year, month] = props.month.split('-')
    return { year: Number(year), month0: Number(month) - 1 }
  })
  const monthLabel = computed(() =>
    t('time.yearMonth', { year: view.value.year, month: view.value.month0 + 1 }),
  )
  const inCurrentMonth = computed(() => props.month === currentMonth)
  const atCurrentMonth = computed(() => props.month >= currentMonth)

  const cells = computed(() =>
    buildCells({
      month: props.month,
      records: props.records,
      status: props.status,
      ready: props.recordsMonth === props.month,
      now,
    }),
  )

  function shift(delta: number) {
    const { year, month0 } = view.value
    const target = new Date(year, month0 + delta, 1)
    emit('changeMonth', `${target.getFullYear()}-${pad2(target.getMonth() + 1)}`)
  }

  function backToCurrentMonth() {
    if (props.loading || inCurrentMonth.value) return
    emit('changeMonth', currentMonth)
  }
</script>

<template>
  <Stack gap="sm" class="select-none">
    <Inline justify="between">
      <Inline gap="sm">
        <Text as="span" size="sm" weight="semibold">{{ monthLabel }}</Text>
        <Button
          v-if="!inCurrentMonth"
          v-tooltip="t('common.calendar.thisMonth')"
          variant="ghost"
          tone="neutral"
          size="sm"
          icon-only
          class="size-6"
          :disabled="loading"
          :aria-label="t('common.calendar.thisMonth')"
          @click="backToCurrentMonth"
        >
          <CalendarDays />
        </Button>
      </Inline>
      <Inline gap="xs">
        <Button
          variant="ghost"
          tone="neutral"
          size="sm"
          icon-only
          :disabled="loading"
          :aria-label="t('common.calendar.prevMonth')"
          @click="shift(-1)"
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          tone="neutral"
          size="sm"
          icon-only
          :disabled="loading || atCurrentMonth"
          :aria-label="t('common.calendar.nextMonth')"
          @click="shift(1)"
        >
          <ChevronRight />
        </Button>
      </Inline>
    </Inline>

    <Grid :cols="7" gap="none" class="text-center">
      <Text v-for="weekday in WEEKDAYS" :key="weekday" as="span" size="xs" tone="muted">
        {{ weekday }}
      </Text>
    </Grid>

    <Grid :cols="7" gap="none">
      <CheckinCalendarDay
        v-for="cell in cells"
        :key="cell.key"
        :cell="cell"
        :status="status"
        @make-up="(date, method) => emit('makeUp', date, method)"
        @purchase="emit('purchase', $event)"
      />
    </Grid>
  </Stack>
</template>

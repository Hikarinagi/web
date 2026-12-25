<script setup lang="ts">
  import { Center, Grid, Stack, Text } from '@hina-ui/vue'
  import { Check } from '@lucide/vue'
  import { motion } from 'motion-v'
  import type { CheckInStatus } from '~/features/checkin/checkin'
  import { signedRuns, weekDays } from '~/features/checkin/week'
  import { TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'CheckinWeek' })

  const props = defineProps<{ status: CheckInStatus }>()

  const { t } = useLocaleText()
  const days = computed(() => weekDays(props.status))
  const runs = computed(() => signedRuns(props.status.week))
</script>

<template>
  <Grid :cols="7" gap="none" class="gap-y-2">
    <Text
      v-for="day in days"
      :key="day.weekday"
      size="xs"
      :tone="day.is_today ? 'default' : 'muted'"
      class="row-start-1 text-center"
    >
      {{ t(`common.weekdayShort.${day.weekday}`) }}
    </Text>
    <Stack
      v-for="run in runs"
      :key="run.start"
      gap="none"
      class="row-start-2 rounded-full bg-accent-soft"
      :style="{
        gridColumn: `${run.start + 1} / span ${run.length}`,
        marginInline: `calc(${50 / run.length}% - var(--spacing) * 4)`,
      }"
      aria-hidden="true"
    />
    <Center
      v-for="(day, index) in days"
      :key="day.date"
      class="row-start-2 h-8"
      :style="{ gridColumn: index + 1 }"
    >
      <motion.span
        v-if="day.checked_in && day.is_today"
        class="flex size-8 items-center justify-center rounded-full bg-accent text-accent-on"
        :initial="{ scale: 0.6 }"
        :animate="{ scale: 1 }"
        :transition="TRANSITION"
      >
        <Check class="size-4" :aria-label="t('checkin.legend.signed')" />
      </motion.span>
      <Check
        v-else-if="day.checked_in"
        class="size-4 text-accent-text"
        :aria-label="t('checkin.legend.signed')"
      />
      <Center
        v-else
        as="span"
        :class="
          cn(
            'size-8 rounded-full text-sm tabular-nums',
            day.is_today ? 'border-2 border-accent font-semibold' : 'text-faint',
          )
        "
      >
        <HikariPoint
          v-if="day.reward"
          v-tooltip="t('checkin.card.reward', day.reward)"
          :class="day.is_today ? 'size-5' : 'size-6'"
          :alt="t('checkin.card.reward', day.reward)"
        />
        <template v-else>{{ day.day }}</template>
      </Center>
    </Center>
  </Grid>
</template>

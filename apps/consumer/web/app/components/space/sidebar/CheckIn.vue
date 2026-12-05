<script setup lang="ts">
  import { Button, Inline, Panel, Stack, Text } from '@hina-ui/vue'
  import type { SpacePageData } from '~~/server/api/pages/space/[id].get'

  defineOptions({ name: 'SpaceSidebarCheckIn' })

  const props = defineProps<{ status: NonNullable<SpacePageData['status']> }>()

  const { t } = useLocaleText()
  const checkin = useCheckin()
  const points = computed(() => checkin.status.value?.points ?? props.status.hikari_point)
  const checkedIn = computed(
    () => checkin.status.value?.checked_in_today ?? props.status.checked_in_today,
  )
  const longest = computed(
    () => checkin.status.value?.longest_streak ?? props.status.longest_check_in_streak,
  )
  const streak = computed(() => checkin.status.value?.streak ?? null)
</script>

<template>
  <Panel :title="t('layout.userMenu.checkin')" :padded="false">
    <Stack gap="sm" class="px-(--hn-panel-p) pb-(--hn-panel-p)">
      <Inline gap="sm" align="end" justify="between" :wrap="false">
        <Inline as="span" gap="xs" align="baseline">
          <HikariPoint class="size-5 self-center" aria-hidden="true" />
          <Text as="span" size="2xl" weight="semibold">{{ points }}</Text>
          <Text as="span" size="xs" tone="muted">{{ t('layout.userMenu.points') }}</Text>
        </Inline>
        <Button
          size="sm"
          :variant="checkedIn ? 'soft' : 'solid'"
          :tone="checkedIn ? 'neutral' : 'accent'"
          class="shrink-0"
          @click="checkin.open()"
        >
          {{ checkedIn ? t('layout.userMenu.checkinCalendar') : t('space.checkIn.go') }}
        </Button>
      </Inline>
      <Text size="xs" tone="muted">
        <template v-if="streak !== null">{{ t('space.checkIn.streak', { streak }) }}</template
        >{{ t('space.checkIn.longest', { longest }) }}
      </Text>
    </Stack>
  </Panel>
</template>

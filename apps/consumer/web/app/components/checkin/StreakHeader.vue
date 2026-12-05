<script setup lang="ts">
  import { Button, Divider, Inline, Skeleton, Stack, Tag, Text } from '@hina-ui/vue'
  import { Flame } from '@lucide/vue'
  import type { CheckInStatus } from '~/features/checkin/checkin'

  defineOptions({ name: 'CheckinStreakHeader' })

  const props = defineProps<{ status: CheckInStatus | null; checking: boolean }>()
  defineEmits<{ checkIn: [] }>()
  const { t } = useLocaleText()

  const milestones = computed(() =>
    [...(props.status?.config.milestones ?? [])].sort((a, b) => a.days - b.days),
  )
</script>

<template>
  <Stack gap="md">
    <Inline justify="between" align="end">
      <Inline gap="xs" align="baseline">
        <HikariPoint class="size-5 self-center" aria-hidden="true" />
        <Text v-if="status" as="span" size="2xl" weight="semibold">{{ status.points }}</Text>
        <Skeleton v-else class="inline-block h-5 w-12 align-middle" />
        <Text as="span" size="xs" tone="muted">{{ t('layout.userMenu.points') }}</Text>
      </Inline>
      <Button :disabled="!status || status.checked_in_today || checking" @click="$emit('checkIn')">
        {{
          status?.checked_in_today ? t('checkin.streak.checkedIn') : t('layout.userMenu.checkin')
        }}
      </Button>
    </Inline>

    <Inline gap="md" class="rounded-lg bg-subtle px-4 py-3">
      <Inline gap="sm">
        <Flame class="size-5 text-accent" aria-hidden="true" />
        <Stack gap="xs">
          <Text v-if="status" as="span" size="lg" weight="semibold" class="leading-none">
            {{ status.streak }}
          </Text>
          <Skeleton v-else class="h-4.5 w-6" />
          <Inline gap="xs">
            <Text as="span" size="xs" tone="muted">{{ t('checkin.streak.current') }}</Text>
            <Question
              :title="t('checkin.streak.rulesTitle')"
              :aria-label="t('checkin.streak.rulesLabel')"
            >
              <Stack gap="sm">
                <Text>{{ t('checkin.streak.accumulate') }}</Text>
                <Text>{{ t('checkin.streak.bonus') }}</Text>
                <Stack v-if="milestones.length" gap="sm">
                  <Text weight="medium">{{ t('checkin.streak.rewards') }}</Text>
                  <Inline gap="sm">
                    <Tag v-for="milestone in milestones" :key="milestone.days" pill>
                      {{ t('checkin.streak.days', { days: milestone.days }) }}
                      <Text
                        as="span"
                        tone="accent"
                        size="xs"
                        class="inline-flex items-center gap-0.5"
                      >
                        +{{ milestone.bonus }}
                        <HikariPoint class="size-3" aria-hidden="true" />
                      </Text>
                    </Tag>
                  </Inline>
                </Stack>
                <Text v-else>{{ t('checkin.streak.noRewards') }}</Text>
                <Text>{{ t('checkin.streak.makeUp') }}</Text>
              </Stack>
            </Question>
          </Inline>
        </Stack>
      </Inline>

      <Divider orientation="vertical" class="h-8" />

      <Stack gap="xs">
        <Text v-if="status" as="span" size="lg" weight="semibold" class="leading-none">
          {{ status.longest_streak }}
        </Text>
        <Skeleton v-else class="h-4.5 w-6" />
        <Text as="span" size="xs" tone="muted">{{ t('checkin.streak.longest') }}</Text>
      </Stack>
    </Inline>
  </Stack>
</template>

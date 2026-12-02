<script setup lang="ts">
  import { Heading, Stack, Text } from '@hina-ui/vue'
  import type { useLotteryEntry } from '~/features/lottery/useLotteryEntry'

  const props = defineProps<{ entry: ReturnType<typeof useLotteryEntry> }>()
  defineEmits<{ comment: [] }>()

  const { t } = useLocaleText()
  const { lottery, flagged, followPending, follow } = props.entry
</script>

<template>
  <Stack as="section" gap="sm">
    <Heading :level="3" size="sm">{{ t('lottery.rules.conditions') }}</Heading>
    <LotteryConditions
      :lottery="lottery"
      :flagged="flagged"
      :follow-pending="followPending"
      @follow="follow"
      @comment="$emit('comment')"
    />
    <Text as="p" size="xs" tone="muted" class="m-0!">{{ t('lottery.recheck') }}</Text>
  </Stack>
</template>

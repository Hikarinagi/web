<script setup lang="ts">
  import { Button, Inline, Stack, Text } from '@hina-ui/vue'
  import { Circle, CircleCheck, CircleX } from '@lucide/vue'
  import { conditionLabel, lotteryHome } from '~/features/lottery/labels'
  import type { BackendLottery } from '~/features/lottery/lottery'

  const props = defineProps<{
    lottery: BackendLottery
    flagged?: boolean
    followPending?: boolean
  }>()
  defineEmits<{ follow: []; comment: [] }>()

  const { t } = useLocaleText()
  const home = computed(() => lotteryHome(props.lottery))
</script>

<template>
  <Stack gap="none" class="gap-1">
    <Inline
      v-for="item in lottery.conditions"
      :key="item.kind"
      gap="sm"
      align="center"
      :wrap="false"
      class="min-h-8"
    >
      <CircleCheck v-if="item.met === true" class="size-4 shrink-0 text-success-text" />
      <CircleX v-else-if="item.met === false && flagged" class="size-4 shrink-0 text-danger-text" />
      <Circle v-else class="size-4 shrink-0 text-faint" />
      <Text as="span" size="sm" class="min-w-0 flex-1">
        {{ conditionLabel(lottery, item.kind) }}
      </Text>
      <template v-if="item.met === false">
        <Button
          v-if="item.kind === 'FOLLOW'"
          size="xs"
          variant="outline"
          tone="neutral"
          :loading="followPending"
          @click="$emit('follow')"
        >
          {{ t('lottery.follow') }}
        </Button>
        <Button
          v-else-if="item.kind === 'COMMENT' && home"
          size="xs"
          variant="outline"
          tone="neutral"
          @click="$emit('comment')"
        >
          {{ t('lottery.comment') }}
        </Button>
      </template>
    </Inline>
  </Stack>
</template>

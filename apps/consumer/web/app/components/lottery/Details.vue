<script setup lang="ts">
  import { Dialog, Stack } from '@hina-ui/vue'
  import { COMMENT_SECTION_HASH, requestCommentFocus } from '~/features/comment/comment'
  import { lotteryHome } from '~/features/lottery/labels'
  import type { useLotteryEntry } from '~/features/lottery/useLotteryEntry'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'LotteryDetails' })

  const props = defineProps<{ entry: ReturnType<typeof useLotteryEntry> }>()

  const { t, d } = useLocaleText()
  const route = useRoute()
  const dialog = useTemplateRef<InstanceType<typeof Dialog>>('dialog')
  const { lottery, result, joinable, action, winners, open, claimOpen, joining, join } = props.entry

  const home = computed(() => lotteryHome(lottery.value))
  const description = computed(() => {
    const { phase, starts_at, draws_at, participant_count: count } = lottery.value
    if (phase === 'CANCELLED') return undefined
    if (phase === 'DRAWING') return t('lottery.card.drawing')
    const at = phase === 'SCHEDULED' ? starts_at : draws_at
    const time = t('lottery.dialog.time', {
      date: formatDate(at, 'monthDay'),
      time: d(Date.parse(at), 'time'),
    })
    if (phase === 'SCHEDULED') return t('lottery.dialog.starts', { time })
    return count > 0
      ? t('lottery.dialog.drawsWith', { time, count })
      : t('lottery.dialog.draws', { time })
  })
  const steps = computed(() => lottery.value.phase === 'OPEN' && !lottery.value.viewer.ineligible)
  let focusing = false

  watch(
    () => dialog.value?.viewport,
    viewport => {
      if (viewport || !focusing) return
      focusing = false
      requestCommentFocus()
    },
  )

  async function comment() {
    open.value = false
    if (!home.value) return
    if (home.value.href === route.path) {
      focusing = true
      return
    }
    await navigateTo({ path: home.value.href, hash: COMMENT_SECTION_HASH })
    requestCommentFocus()
  }
</script>

<template>
  <Dialog
    ref="dialog"
    v-model:open="open"
    :title="lottery.title"
    :description="description"
    size="md"
  >
    <template #content>
      <Stack gap="xl" class="[text-spacing-trim:trim-start]">
        <LotteryDetailViewer :entry="entry" />
        <LotteryDetailPrizes :prizes="lottery.prizes" />
        <LotteryDetailSteps v-if="steps" :entry="entry" @comment="comment" />
        <LotteryDetailWinners
          v-if="lottery.phase === 'ANNOUNCED'"
          :winners="winners"
          :refill="lottery.refill"
        />
        <LotteryDetailRules :lottery="lottery" />
      </Stack>
    </template>
    <template v-if="action || joinable" #footer>
      <Button
        v-if="action"
        block
        :variant="result?.status === 'PENDING' ? 'solid' : 'soft'"
        :tone="result?.status === 'PENDING' ? 'accent' : 'neutral'"
        @click="claimOpen = true"
      >
        {{ t(`lottery.action.${action}`) }}
      </Button>
      <Button v-else block login-required :loading="joining" @click="join">
        {{ t('lottery.joinTitle') }}
      </Button>
    </template>
  </Dialog>
</template>

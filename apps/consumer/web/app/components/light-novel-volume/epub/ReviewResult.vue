<script setup lang="ts">
  import { Alert, List, ListItem, Spinner, Stack, Text } from '@hina-ui/vue'
  import type { EpubReview, EpubReviewStatus } from '~/features/light-novel-volume/epub-correction'

  defineOptions({ name: 'LightNovelVolumeEpubReviewResult' })
  const props = defineProps<{
    review: EpubReview | null
    isTerminal: boolean
    status: EpubReviewStatus | null
    mode: 'fix' | 'fill'
  }>()

  const { t } = useLocaleText()
  const pendingHint = computed(() => t(`lightNovelVolume.epubReview.pending.${props.mode}`))
  const passed = computed(() => t(`lightNovelVolume.epubReview.passed.${props.mode}`))
  const needsHuman = computed(() => t(`lightNovelVolume.epubReview.needsHuman.${props.mode}`))
  const rejected = computed(() => t(`lightNovelVolume.epubReview.rejected.${props.mode}`))
  const failed = computed(() => t(`lightNovelVolume.epubReview.failed.${props.mode}`))

  const result = computed(() => {
    switch (props.status) {
      case 'PASSED':
        return { tone: 'success' as const, text: passed.value }
      case 'NEEDS_HUMAN':
        return { tone: 'info' as const, text: needsHuman.value }
      case 'REJECTED':
        return { tone: 'warning' as const, text: rejected.value }
      default:
        return { tone: 'danger' as const, text: failed.value }
    }
  })
</script>

<template>
  <Stack gap="md">
    <Stack v-if="!isTerminal" gap="sm" align="center" class="py-6 text-center">
      <Spinner size="lg" />
      <Text size="sm" weight="medium">{{ t('lightNovelVolume.epubReview.checking') }}</Text>
      <Text size="xs" tone="muted">{{ pendingHint }}</Text>
    </Stack>

    <Alert :open="isTerminal" :tone="result.tone">{{ result.text }}</Alert>

    <List v-if="isTerminal && review?.reasons?.length && status !== 'PASSED'">
      <ListItem v-for="(reason, index) in review?.reasons ?? []" :key="index">
        <Text as="span" size="sm" tone="muted">{{ reason }}</Text>
      </ListItem>
    </List>
  </Stack>
</template>

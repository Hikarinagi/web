<script setup lang="ts">
  import { Spoiler, Stack, Text } from '@hina-ui/vue'
  import type { FeedItemByType } from '~/features/feed/feed'

  const props = defineProps<{ item: FeedItemByType<'light_novel_volume_rate'> }>()

  const { t } = useLocaleText()
  const volumeName = computed(
    () =>
      props.item.volume_ref.name_cn ||
      props.item.volume_ref.name ||
      t('feed.volumeRate.number', { number: props.item.volume_ref.volume_number ?? '?' }),
  )
</script>

<template>
  <Stack gap="none" class="gap-3">
    <Text>{{ t('feed.volumeRate.finished', { name: volumeName }) }}</Text>
    <FeedWorkRefCard :work-ref="item.work_ref" :score="item.rate" />
    <Text v-if="item.rate_content" class="leading-relaxed wrap-anywhere whitespace-pre-wrap">
      <Spoiler v-if="item.is_spoiler" force-fallback class="pointer-events-none">{{
        item.rate_content
      }}</Spoiler>
      <template v-else>{{ item.rate_content }}</template>
    </Text>
  </Stack>
</template>

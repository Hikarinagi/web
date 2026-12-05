<script setup lang="ts">
  import { Center, Inline, Link, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { workPath as toWorkPath } from '#shared/utils/work'
  import type { FeedItemByType } from '~/features/feed/feed'
  import { finishHours, statusVerb } from '~/features/feed/labels'
  import {
    GALGAME_STATUS_ICON,
    LIGHT_NOVEL_STATUS_ICON,
    MANGA_STATUS_ICON,
  } from '~/features/rate/status-icon'

  const props = defineProps<{
    item:
      | FeedItemByType<'galgame_status'>
      | FeedItemByType<'light_novel_status'>
      | FeedItemByType<'manga_status'>
  }>()

  const { t } = useLocaleText()
  const verb = computed(() => statusVerb(props.item.type, props.item.status))
  const icon = computed(() => {
    const icons =
      props.item.type === 'galgame_status'
        ? GALGAME_STATUS_ICON
        : props.item.type === 'light_novel_status'
          ? LIGHT_NOVEL_STATUS_ICON
          : MANGA_STATUS_ICON
    return icons[props.item.status]
  })
  const hours = computed(() =>
    'time_to_finish_minutes' in props.item ? finishHours(props.item.time_to_finish_minutes) : null,
  )
  const timeLabel = computed(() =>
    t(props.item.type === 'galgame_status' ? 'feed.status.totalPlay' : 'feed.status.totalRead'),
  )
  const workPath = computed(() => toWorkPath(props.item.work_ref.work_type, props.item.work_ref.id))
</script>

<template>
  <Inline gap="none" align="start" :wrap="false" class="gap-1.5">
    <Center class="h-(--text-base--line-height) shrink-0">
      <component :is="icon" class="size-4 text-accent-text" />
    </Center>
    <Text as="span">
      {{ verb }}
      <WorkCardTrigger :work-type="item.work_ref.work_type" :work-id="item.work_ref.id">
        <Link :as="NuxtLink" :to="workPath" tone="neutral" class="font-medium">
          {{ t('feed.status.workTitle', { title: item.work_ref.title }) }}
        </Link>
      </WorkCardTrigger>
      <Text v-if="hours" as="span" tone="muted">{{
        t('feed.status.time', { label: timeLabel, hours })
      }}</Text>
    </Text>
  </Inline>
</template>

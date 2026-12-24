<script setup lang="ts">
  import { Panel, Stack } from '@hina-ui/vue'
  import type { FeedSidebarData } from '~~/server/features/feed/sidebar'
  import type { CheckInStatus } from '~/features/checkin/checkin'

  defineProps<{ data: FeedSidebarData; checkIn?: CheckInStatus | null }>()

  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="md">
    <FeedSidebarCarousel v-if="data.carousel" :carousel="data.carousel" />

    <template v-if="data.authenticated">
      <CheckinCard v-if="checkIn" :initial="checkIn" />

      <Panel
        v-if="data.going.items.length"
        :title="t('common.playingReading')"
        :count="data.going.total"
        :padded="false"
      >
        <FeedSidebarStatusBoard :items="data.going.items" />
      </Panel>

      <Panel
        v-if="data.followed_topics.items.length"
        :title="t('feed.sidebar.followedTopics')"
        :padded="false"
      >
        <FeedSidebarTopicList :topics="data.followed_topics.items" />
      </Panel>
      <Panel v-if="data.hot_topics.length" :title="t('feed.sidebar.hotTopics')" :padded="false">
        <FeedSidebarTopicList :topics="data.hot_topics" />
      </Panel>

      <Panel v-if="data.suggestions.length" :title="t('feed.sidebar.suggestions')" :padded="false">
        <FeedSidebarSuggestedUsers :users="data.suggestions" />
      </Panel>
    </template>

    <template v-else>
      <FeedSidebarLoginCard />
      <Panel v-if="data.hot_topics.length" :title="t('feed.sidebar.hotTopics')" :padded="false">
        <FeedSidebarTopicList :topics="data.hot_topics" />
      </Panel>
    </template>
  </Stack>
</template>

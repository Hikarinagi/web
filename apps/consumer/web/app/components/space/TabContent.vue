<script setup lang="ts">
  import type { SpacePageData } from '~~/server/api/pages/space/[id].get'
  import type { SpaceTabPageData } from '~~/server/api/pages/space/[id]/tab.get'

  defineOptions({ name: 'SpaceTabContent' })
  defineProps<{ userId: number; shell: SpacePageData; page: SpaceTabPageData }>()
</script>

<template>
  <SpaceTabsFeed
    v-if="page.active_tab === 'feed' && page.feed"
    :user-id="userId"
    :is-self="shell.is_self"
    :feed="page.feed"
  />
  <SpaceTabsArticles
    v-else-if="page.active_tab === 'articles' && page.contents"
    :user-id="userId"
    :contents="page.contents"
  />
  <SpaceTabsContentManage
    v-else-if="page.active_tab === 'my-posts' && page.managed"
    :managed="page.managed"
    type="post"
  />
  <SpaceTabsContentManage
    v-else-if="page.active_tab === 'my-articles' && page.managed"
    :managed="page.managed"
    type="article"
  />
  <SpaceTabsRates
    v-else-if="page.active_tab === 'rates' && page.rates"
    :user-id="userId"
    :is-self="shell.is_self"
    :rates="page.rates"
    :counts="shell.statistics.rate_status_counts"
  />
  <SpaceTabsCollections
    v-else-if="page.active_tab === 'collections' && page.collections"
    :user-id="userId"
    :is-self="shell.is_self"
    :collections="page.collections"
  />
  <SpaceTabsContributions
    v-else-if="page.active_tab === 'contributions' && page.contributions"
    :user-id="userId"
    :contributions="page.contributions"
    :statistics="shell.statistics"
  />
  <SpaceTabsFollows
    v-else-if="page.active_tab === 'follows' && page.following && page.followers"
    :user-id="userId"
    :is-self="shell.is_self"
    :following-count="shell.profile.following_count"
    :follower-count="shell.profile.follower_count"
    :following="page.following"
    :followers="page.followers"
    :producers="page.producers"
    :people="page.people"
  />
  <SpaceTabsBookshelf
    v-else-if="page.active_tab === 'bookshelf' && shell.is_self && page.bookshelf"
    :user-id="userId"
    :bookshelf="page.bookshelf"
  />
  <SpaceTabsHistory
    v-else-if="page.active_tab === 'history' && shell.is_self && page.history"
    :key="page.history.shelf"
    :history="page.history"
  />
</template>

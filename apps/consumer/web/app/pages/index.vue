<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { FeedScope } from '~/features/feed/feed'
  import { homeFeedSource } from '~/features/feed/sources'
  import { useFeedRefreshSignal, useFeedReset } from '~/features/feed/useFeedStream'
  import { useFeedTabs } from '~/features/feed/useFeedTabs'

  defineOptions({ name: 'HomePage' })
  definePageMeta({ footer: false, container: 'full', headerFlush: true })

  const { request: requestFeedRefresh } = useFeedRefreshSignal()
  const { scope } = useFeedTabs(requestFeedRefresh)

  const landedScope = scope.value
  const { data, refresh } = await useHikariApiData(`/api/pages/home?tab=${landedScope}`)

  const seedFor = (key: FeedScope) => () => (key === landedScope ? data.value?.feed : undefined)
  const allSource = homeFeedSource('all', seedFor('all'))
  const recommendSource = homeFeedSource('recommend', seedFor('recommend'))
  const latestSource = homeFeedSource('latest', seedFor('latest'))
  const followingSource = homeFeedSource('following', seedFor('following'))
  const mounted = ref<Partial<Record<FeedScope, boolean>>>({})
  watch(
    scope,
    s => {
      if (s !== 'recommend') mounted.value = { ...mounted.value, [s]: true }
      if (import.meta.client) window.scrollTo({ top: 0, behavior: 'instant' })
    },
    { immediate: true },
  )

  const auth = useAuthStore()
  const router = useRouter()
  const resetFeed = useFeedReset()
  watch(
    () => auth.isAuthenticated,
    isAuthed => {
      if (!isAuthed && scope.value === 'following') void router.replace({ path: '/', query: {} })
      resetFeed()
      if (import.meta.client) window.scrollTo(0, 0)
      if (data.value && data.value.sidebar.authenticated !== isAuthed) refresh()
    },
  )
</script>

<template>
  <FeedPageShell v-if="data" lock-overscroll flush>
    <template #top>
      <FeedTabs class="-mx-4 w-[calc(100%+2rem)] px-4 lg:hidden" @select="requestFeedRefresh" />
    </template>

    <template #nav>
      <FeedTabs orientation="vertical" @select="requestFeedRefresh" />
    </template>

    <Stack gap="none">
      <FeedComposer class="mb-4" />
      <FeedList
        v-show="scope === 'recommend'"
        :source="recommendSource"
        :active="scope === 'recommend'"
      />
      <FeedList
        v-if="mounted.all"
        v-show="scope === 'all'"
        :source="allSource"
        :active="scope === 'all'"
      />
      <FeedList
        v-if="mounted.latest"
        v-show="scope === 'latest'"
        :source="latestSource"
        :active="scope === 'latest'"
      />
      <FeedList
        v-if="mounted.following"
        v-show="scope === 'following'"
        :source="followingSource"
        :active="scope === 'following'"
      />
    </Stack>

    <template #sidebar>
      <FeedSidebar :data="data.sidebar" :check-in="data.check_in" />
    </template>
  </FeedPageShell>
</template>

<script setup lang="ts">
  import type { FeedResponse } from '~/features/feed/feed'
  import { spaceFeedSource, spaceStoreId } from '~/features/feed/sources'
  import { useFeedReset } from '~/features/feed/useFeedStream'

  defineOptions({ name: 'SpaceTabsFeed' })

  const props = defineProps<{
    userId: number
    isSelf: boolean
    feed: FeedResponse
  }>()

  const source = spaceFeedSource(props.userId, props.isSelf, () => props.feed)
  const reset = useFeedReset(spaceStoreId(props.userId))
  const auth = useAuthStore()
  watch(() => auth.isAuthenticated, reset)
</script>

<template>
  <FeedList :source="source" class="max-lg:-mt-4.5" />
</template>

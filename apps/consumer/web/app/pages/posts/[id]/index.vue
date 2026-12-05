<script setup lang="ts">
  import { Heading, Stack } from '@hina-ui/vue'
  import { COMMENT_DETAIL_ACTIONS_KEY } from '~/features/comment/detailBar'
  import { commentFocusId } from '~/features/comment/comment'
  import { postSeo } from '~/features/seo/post'
  import { useViewPing } from '~/features/interaction/useViewPing'

  defineOptions({ name: 'PagePostDetail' })
  definePageMeta({ footer: false, bottomBar: false, container: 'full' })

  const route = useRoute()
  const postId = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)
  const focusComment = commentFocusId(route.query.comment)

  const { data } = await useHikariApiData(
    focusComment != null
      ? `/api/pages/posts/${postId}?comment=${focusComment}`
      : `/api/pages/posts/${postId}`,
    { fatal: true },
  )
  useViewPing('post', postId)

  const firstPoll = computed(() => data.value?.post.entity_summaries.polls[0] ?? null)
  const carriedLottery = computed(() => {
    const lottery = data.value?.lottery
    const inBody = data.value?.post.entity_summaries.lotteries.some(l => l.id === lottery?.id)
    return lottery && !inBody ? lottery : null
  })
  const bodyDoc = computed(() => {
    const doc = data.value?.post.content_json
    if (!doc?.content) return doc
    return { ...doc, content: doc.content.filter(node => node.type !== 'poll') }
  })

  const { t } = useLocaleText()
  const seo = computed(() => (data.value ? postSeo(data.value, t) : null))

  useHikariSeoMeta({
    title: () => seo.value?.title ?? 'Post',
    description: () => seo.value?.description,
    card: { type: 'post', id: postId },
    type: 'article',
    schemaOrg: seo.value?.schema,
  })

  if (data.value) {
    provide(COMMENT_DETAIL_ACTIONS_KEY, {
      like: {
        kind: 'post',
        id: data.value.post.id,
        count: data.value.post.like_count,
        liked: data.value.post.liked,
      },
      favorite: {
        type: 'post',
        id: data.value.post.id,
        favorited: data.value.favorite?.favorited ?? false,
        pickerTitle: t('common.favoritePickerThis', {
          kind: t(data.value.post.covers.length > 0 ? 'common.kind.post' : 'common.kind.shortPost'),
        }),
      },
      shareTo: `/posts/${data.value.post.id}`,
    })
  }
</script>

<template>
  <FeedPageShell v-if="data">
    <Stack as="article" gap="none">
      <PostImages :covers="data.post.covers" />

      <Heading v-if="data.post.title" :level="1" class="mt-6 leading-snug wrap-anywhere">
        {{ data.post.title }}
      </Heading>

      <PostAuthorBar
        v-if="data.post.creator"
        class="mt-5"
        :author="data.author"
        :creator="data.post.creator"
        :created-at="data.post.created_at"
        :post-id="data.post.id"
      />

      <HikariContent
        v-if="bodyDoc"
        :doc="bodyDoc"
        :summaries="data.post.entity_summaries"
        :emoji-sets="data.post.emoji_sets"
        preset="post"
        class="mt-5"
      />

      <HikariContentNodesPollCard v-if="firstPoll" :poll="firstPoll" />

      <LotteryCard v-if="carriedLottery" :initial="carriedLottery" class="mt-5" />

      <PostRelatedWorks
        v-if="data.post.related_works.length"
        :works="data.post.related_works"
        class="mt-8"
      />

      <PostFooter :post="data.post" :favorited="data.favorite?.favorited ?? false" class="mt-8" />

      <CommentSection
        target-type="post"
        :target-id="data.post.id"
        :initial="data.comments"
        :author-id="data.post.creator?.id ?? null"
        :allow-comment="data.post.allow_comment !== 'DISALLOW'"
        class="mt-10"
      />
    </Stack>

    <template #sidebar>
      <FeedSidebar :data="data.sidebar" />
    </template>
  </FeedPageShell>
</template>

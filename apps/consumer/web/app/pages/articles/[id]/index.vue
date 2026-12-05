<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { COMMENT_DETAIL_ACTIONS_KEY } from '~/features/comment/detailBar'
  import { commentFocusId } from '~/features/comment/comment'
  import { articleSeo } from '~/features/seo/article'
  import { useViewPing } from '~/features/interaction/useViewPing'

  defineOptions({ name: 'PageArticleDetail' })
  definePageMeta({ footer: false, bottomBar: false, container: 'full' })

  const route = useRoute()
  const articleId = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)
  const focusComment = commentFocusId(route.query.comment)

  const { data } = await useHikariApiData(
    focusComment != null
      ? `/api/pages/articles/${articleId}?comment=${focusComment}`
      : `/api/pages/articles/${articleId}`,
    { fatal: true },
  )
  useViewPing('article', articleId)

  const carriedLottery = computed(() => {
    const lottery = data.value?.lottery
    const inBody = data.value?.article.entity_summaries.lotteries.some(l => l.id === lottery?.id)
    return lottery && !inBody ? lottery : null
  })

  const { t } = useLocaleText()
  const seo = computed(() => (data.value ? articleSeo(data.value, t) : null))

  useHikariSeoMeta({
    title: () => seo.value?.title ?? 'Article',
    description: () => seo.value?.description,
    card: { type: 'article', id: articleId },
    type: 'article',
    schemaOrg: seo.value?.schema,
  })

  if (data.value) {
    const a = data.value.article
    provide(COMMENT_DETAIL_ACTIONS_KEY, {
      like: { kind: 'article', id: a.id, count: a.like_count, liked: a.liked },
      favorite: {
        type: 'article',
        id: a.id,
        favorited: data.value.favorite?.favorited ?? false,
        pickerTitle: t('common.favoritePickerThis', {
          kind: t(
            a.related_galgame_rate_id || a.related_light_novel_rate_id
              ? 'common.kind.review'
              : 'common.kind.article',
          ),
        }),
      },
      shareTo: `/articles/${a.id}`,
    })
  }
</script>

<template>
  <FeedPageShell v-if="data" :follow="false">
    <Stack as="article" gap="none">
      <ArticleHeader :article="data.article" :author="data.author" />
      <HikariContent
        v-if="data.article.content_json"
        :doc="data.article.content_json"
        :summaries="data.article.entity_summaries"
        :emoji-sets="data.article.emoji_sets"
        preset="article"
        class="mt-8"
      />
      <LotteryCard v-if="carriedLottery" :initial="carriedLottery" class="mt-8" />
      <ArticleFooter
        :article="data.article"
        :favorited="data.favorite?.favorited ?? false"
        class="mt-10"
      />

      <CommentSection
        target-type="article"
        :target-id="data.article.id"
        :initial="data.comments"
        :author-id="data.article.creator?.id ?? null"
        :allow-comment="data.article.allow_comment !== 'DISALLOW'"
        class="mt-10"
      />
    </Stack>

    <template #sidebar>
      <ArticleSidebar :data="data" />
    </template>

    <ArticleMobileToc :doc="data.article.content_json" />
  </FeedPageShell>
</template>

<script setup lang="ts">
  import { Inline, Link, Stack, Tag } from '@hina-ui/vue'
  import { Hash } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { ArticlePageData } from '~~/server/api/pages/articles/[id].get'

  const props = defineProps<{ article: ArticlePageData['article']; favorited?: boolean }>()

  const { t } = useLocaleText()
  const pickerTitle = computed(() =>
    t('common.favoritePickerThis', {
      kind: t(
        props.article.related_galgame_rate_id || props.article.related_light_novel_rate_id
          ? 'common.kind.review'
          : 'common.kind.article',
      ),
    }),
  )
</script>

<template>
  <Stack gap="none" class="gap-5">
    <Inline
      v-if="article.topics.length || article.sections.length"
      gap="none"
      align="center"
      class="gap-x-3 gap-y-2"
    >
      <Link
        v-for="rel in article.topics"
        :key="`t${rel.topic.id}`"
        :as="NuxtLink"
        :to="`/topics/${rel.topic.id}`"
        class="inline-flex items-center gap-0.5 text-sm"
      >
        <Hash class="size-3.5" />
        {{ rel.topic.name }}
      </Link>
      <Tag
        v-for="s in article.sections"
        :key="`s${s.section.id}`"
        :as="NuxtLink"
        :to="`/sections/${s.section.id}`"
        pill
        class="hn-state-layer hn-interactive px-2.5 text-muted"
      >
        {{ s.section.name }}
      </Tag>
    </Inline>
    <ArticleActionBar
      :article-id="article.id"
      :like-count="article.like_count"
      :liked="article.liked"
      :favorited="favorited"
      :picker-title="pickerTitle"
    />
  </Stack>
</template>

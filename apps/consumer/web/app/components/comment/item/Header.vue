<script setup lang="ts">
  import { Inline, Tag, Text } from '@hina-ui/vue'
  import { timeFromNow } from '#imports'
  import { CornerDownRight, Pin } from '@lucide/vue'
  import type { CommentItem, CommentNode } from '~/features/comment/comment'

  defineOptions({ name: 'CommentItemHeader' })

  const props = withDefaults(
    defineProps<{ comment: CommentItem | CommentNode; authorId?: number | null }>(),
    { authorId: null },
  )

  const { t } = useLocaleText()

  const author = computed(() => props.comment.author)
  const isAuthor = computed(() => props.authorId != null && author.value?.id === props.authorId)
  const isEdited = computed(() => !props.comment.is_deleted && props.comment.is_edited)
  const replyTo = computed(() => props.comment.reply_to_comment?.author ?? null)
</script>

<template>
  <Inline as="header" gap="none" align="center" class="gap-x-2 gap-y-1 text-sm">
    <UserName :user="author" :fallback="t('comment.deletedUser')" class="font-semibold text-fg" />
    <UserBadges :user="author" />
    <Tag v-if="isAuthor" tone="accent">{{ t('common.author') }}</Tag>
    <Tag v-if="comment.is_pinned" tone="neutral">
      <Pin class="size-3" />
      {{ t('common.pinned') }}
    </Tag>
    <Inline
      v-if="replyTo"
      as="span"
      gap="none"
      align="center"
      :wrap="false"
      class="gap-1 text-xs text-muted"
    >
      <CornerDownRight class="size-3 shrink-0" />
      <Inline as="span" gap="none" align="center" :wrap="false" class="gap-1">
        {{ t('comment.reply') }}
        <UserName
          :user="replyTo"
          :handle="false"
          :fallback="t('comment.deletedUser')"
          class="font-medium text-fg"
        />
      </Inline>
    </Inline>
    <Text as="span" size="xs" tone="muted">{{ timeFromNow(comment.created_at) }}</Text>
    <Text v-if="isEdited" as="span" size="xs" tone="faint">{{ t('comment.edited') }}</Text>
  </Inline>
</template>

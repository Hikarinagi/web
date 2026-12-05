<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { COMMENT_THREAD_KEY } from '~/features/comment/useThread'

  defineOptions({ name: 'CommentList' })

  defineProps<{ authorId?: number | null }>()

  const thread = inject(COMMENT_THREAD_KEY)!
  const { items, loading, hasMoreUp, hasMoreDown, loadMoreUp, loadMoreDown } = thread
  const { t } = useLocaleText()

  const visibleItems = computed(() => items.value.filter(c => !c.is_deleted || c.child_total > 0))

  const listEl = ref<ComponentPublicInstance | null>(null)
  const topSentinel = ref<ComponentPublicInstance | null>(null)
  const bottomSentinel = ref<ComponentPublicInstance | null>(null)
  const loadingUp = ref(false)

  function topAnchor(): HTMLElement | null {
    const nodes = unrefElement(listEl)?.querySelectorAll<HTMLElement>('article[id^="comment-"]')
    if (!nodes) return null
    for (const n of nodes) if (n.getBoundingClientRect().bottom > 0) return n
    return null
  }

  async function onTopEnter() {
    if (!hasMoreUp.value || loading.value || loadingUp.value) return
    const el = document.scrollingElement ?? document.documentElement
    const anchor = topAnchor()
    const anchorTop = anchor?.getBoundingClientRect().top ?? 0
    loadingUp.value = true
    await nextTick()
    if (anchor) el.scrollTop += anchor.getBoundingClientRect().top - anchorTop
    await loadMoreUp()
    loadingUp.value = false
    await nextTick()
    if (anchor) el.scrollTop += anchor.getBoundingClientRect().top - anchorTop
  }

  useIntersectionObserver(
    topSentinel,
    ([entry]) => {
      if (entry?.isIntersecting) void onTopEnter()
    },
    { rootMargin: '300px' },
  )
  useIntersectionObserver(
    bottomSentinel,
    ([entry]) => {
      if (entry?.isIntersecting && !loadingUp.value) loadMoreDown()
    },
    { rootMargin: '300px' },
  )
</script>

<template>
  <Stack gap="none">
    <Text v-if="!visibleItems.length && !loading" size="sm" tone="muted" class="py-8 text-center">
      {{ t('comment.empty') }}
    </Text>

    <template v-else>
      <Stack ref="topSentinel" gap="none" aria-hidden="true" class="h-px" />
      <Stack v-if="loadingUp" gap="lg" class="pb-6">
        <CommentItemSkeleton v-for="i in 2" :key="i" />
      </Stack>

      <Stack ref="listEl" gap="lg">
        <CommentItem v-for="c in visibleItems" :key="c.id" :comment="c" :author-id="authorId" />
      </Stack>

      <Stack ref="bottomSentinel" gap="none" aria-hidden="true" class="h-px" />

      <Stack v-if="loading && !loadingUp" gap="lg" class="pt-6">
        <CommentItemSkeleton v-for="i in 2" :key="i" />
      </Stack>
      <Text
        v-else-if="!hasMoreDown && visibleItems.length"
        size="xs"
        tone="muted"
        class="py-5 text-center"
      >
        {{ t('common.noMore') }}
      </Text>
    </template>
  </Stack>
</template>

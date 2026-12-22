<script setup lang="ts">
  import { Prose } from '@hina-ui/vue'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'DeveloperReferenceMarkdown' })
  defineProps<{ html: string; inline?: boolean }>()

  function follow(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const href = (event.target as HTMLElement | null)?.closest('a')?.getAttribute('href')
    if (!href?.startsWith('/')) return
    event.preventDefault()
    void navigateTo(href)
  }
</script>

<template>
  <Prose
    :as="inline ? 'span' : 'div'"
    :html
    :class="cn('min-w-0 text-sm text-muted', inline && '[&_code]:whitespace-nowrap')"
    @click="follow"
  />
</template>

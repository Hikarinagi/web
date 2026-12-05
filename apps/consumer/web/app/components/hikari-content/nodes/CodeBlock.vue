<script setup lang="ts">
  import type { EditorNode } from '@hikarinagi/editor-schema'

  defineOptions({ name: 'HikariContentNodesCodeBlock' })

  const props = defineProps<{ node: EditorNode }>()

  const text = computed(() =>
    (props.node.content ?? []).map(c => (typeof c.text === 'string' ? c.text : '')).join(''),
  )
  const language = computed(() => {
    const lang = props.node.attrs?.language
    return typeof lang === 'string' && lang.length > 0 ? lang : null
  })
</script>

<template>
  <pre><code :class="language ? `language-${language}` : undefined">{{ text }}</code></pre>
</template>

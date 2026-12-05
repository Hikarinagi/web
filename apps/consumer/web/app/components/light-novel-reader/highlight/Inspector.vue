<script setup lang="ts">
  import { Popover, Sheet } from '@hina-ui/vue'
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderHighlightInspector' })

  const { highlights, shell } = useReader()
  const { inspector } = highlights
  const { phone } = shell
  const { t } = useLocaleText()
</script>

<template>
  <Sheet v-if="phone" v-model:open="inspector.open" :title="t('lightNovelReader.noteDetail')">
    <template #content><LightNovelReaderHighlightDetail quoted /></template>
  </Sheet>
  <Popover
    v-else
    v-model:open="inspector.open"
    :anchor="inspector.anchor"
    :modal="false"
    side="top"
    :aria-label="t('lightNovelReader.noteDetail')"
    class="w-80"
    @open-auto-focus.prevent
    @close-auto-focus.prevent
  >
    <template #content><LightNovelReaderHighlightDetail /></template>
  </Popover>
</template>

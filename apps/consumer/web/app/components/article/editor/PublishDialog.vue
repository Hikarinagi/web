<script setup lang="ts">
  import { Button, Dialog, Sheet } from '@hina-ui/vue'
  import type { ArticleEditorHost } from './composables/useArticleEditor'

  defineOptions({ name: 'ArticleEditorPublishDialog' })

  const narrow = useNarrow()
  const mounted = useMounted()
  const asSheet = computed(() => mounted.value && narrow.value)
  const panel = computed(() => (asSheet.value ? Sheet : Dialog))
  const panelProps = computed(() => (asSheet.value ? { class: 'h-[70dvh]' } : { size: 'md' }))

  const props = defineProps<{ host: ArticleEditorHost }>()
  const visible = defineModel<boolean>('visible', { default: false })

  const { publishing, canPublish, publish } = props.host
  const { t } = useLocaleText()

  function close() {
    if (!publishing.value) visible.value = false
  }
</script>

<template>
  <component
    :is="panel"
    v-model:open="visible"
    :title="t('article.publish.title')"
    :locked="publishing"
    v-bind="panelProps"
  >
    <template #content>
      <ArticleEditorPublishForm :host="host" />
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="publishing" @click="close">{{
        t('common.cancel')
      }}</Button>
      <Button :loading="publishing" :disabled="!canPublish" @click="publish">{{
        t('article.publish.confirm')
      }}</Button>
    </template>
  </component>
</template>

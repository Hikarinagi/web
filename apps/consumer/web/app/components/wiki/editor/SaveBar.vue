<script setup lang="ts">
  import { AlertDialog, Button, Container, Inline, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'

  defineOptions({ name: 'WikiEditorSaveBar' })

  const editor = inject(ENTRY_EDITOR)!
  const count = computed(() => editor.count.value)
  const active = usePageActive()
  const saving = useQueryPanel('save')
  const discarding = useQueryPanel('discard')
  const { t } = useLocaleText()

  useEventListener('keydown', event => {
    if (!active.value) return
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
    event.preventDefault()
    if (count.value && !saving.value) saving.value = true
  })
</script>

<template>
  <Inline
    v-if="count"
    as="footer"
    gap="none"
    class="z-10 shrink-0 border-t border-line bg-surface py-3"
  >
    <Container size="lg">
      <Inline gap="sm" align="center" justify="between" :wrap="false">
        <Text size="sm" weight="medium">{{ t('wiki.editor.changed', { count }) }}</Text>
        <Inline gap="sm" align="center" :wrap="false">
          <Button variant="ghost" tone="neutral" @click="discarding = true">
            {{ t('wiki.editor.discard') }}
          </Button>
          <Button @click="saving = true">{{ t('common.save') }}</Button>
        </Inline>
      </Inline>
    </Container>
  </Inline>
  <AlertDialog
    v-model:open="discarding"
    :title="t('wiki.editor.discardTitle')"
    :description="t('wiki.editor.discardHint', { count })"
    tone="danger"
    :confirm-text="t('wiki.editor.discard')"
    :cancel-text="t('common.continueEditing')"
    @confirm="editor.discard()"
  />
</template>

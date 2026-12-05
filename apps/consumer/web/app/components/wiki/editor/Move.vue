<script setup lang="ts">
  import { Button, Dialog, FormField, Select } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EntryStatement } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiEditorMove' })

  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const nav = usePageNav()
  const target = ref<number | null>(null)
  const { t } = useLocaleText()

  const asked = computed(() => {
    const [entry, property, id] = String(route.query.move ?? '').split('|')
    const owner = Number(entry)
    const statement = Number(id)
    if (!Number.isInteger(owner) || !Number.isInteger(statement) || !property) return null
    return { owner, property: property as EntryStatement['property'], statement }
  })
  const item = computed(() =>
    asked.value
      ? editor
          .property(asked.value.owner, asked.value.property)
          .values.find(value => value.id === asked.value!.statement)
      : undefined,
  )
  const options = computed(() => {
    const owner = asked.value?.owner
    const type = editor.members.value.find(member => member.id === owner)?.type
    return editor.members.value
      .filter(member => member.id !== owner && member.type === type)
      .map(member => ({ value: member.id, label: member.entry?.label || t('common.untitled') }))
  })
  const active = usePageActive()
  const open = computed({
    get: () => active.value && Boolean(item.value && options.value.length),
    set: next => {
      if (!next) void nav.close(['move'])
    },
  })

  watch(open, next => {
    if (next) target.value = null
  })

  function confirm() {
    if (!asked.value || !item.value || target.value === null) return
    editor.move(asked.value.statement, target.value)
    open.value = false
  }
</script>

<template>
  <Dialog v-model:open="open" :title="t('wiki.field.relocate')" size="sm">
    <template #content>
      <FormField :label="t('wiki.editor.moveTo')">
        <Select v-model="target" :options="options" :placeholder="t('wiki.editor.pickEntry')" />
      </FormField>
    </template>
    <template #footer>
      <Button variant="ghost" tone="neutral" @click="open = false">{{ t('common.cancel') }}</Button>
      <Button :disabled="target === null" @click="confirm">{{ t('wiki.editor.move') }}</Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Textarea, toast } from '@hina-ui/vue'
  import type { EditableEntry } from '~/features/wiki/editor/draft'
  import { reasonSchema } from '~/features/wiki/schemas/governance.schema'

  defineOptions({ name: 'WikiEditorRestore' })

  const props = defineProps<{ entry: EditableEntry }>()
  const emit = defineEmits<{ done: [] }>()
  const open = defineModel<boolean>('open', { required: true })
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const values = reactive({ reason: '' })
  const submitting = ref(false)
  const bus = useWikiSavedBus()
  const { t } = useLocaleText()

  watch(open, next => {
    if (!next) return
    form.value?.reset()
    values.reason = ''
  })

  async function submit() {
    submitting.value = true
    try {
      const result = await hikariRequest('/api/v3/wiki/edits', {
        method: 'POST',
        body: {
          operations: [{ op: 'undelete', entry: props.entry.id }],
          base: [{ entry_id: props.entry.id, revision: props.entry.revision }],
          note: values.reason.trim(),
        },
      })
      bus.emit(result.entries)
      toast.success(t('wiki.editor.restored'), {
        action: {
          label: t('wiki.editor.viewSaved'),
          onClick: () => void navigateTo(`/create/wiki/changes/${result.edit_id}`),
        },
      })
      open.value = false
      emit('done')
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="open" :title="t('wiki.editor.restoreEntry')" size="sm" :locked="submitting">
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="reasonSchema"
        :disabled="submitting"
        @submit="submit"
      >
        <FormField name="reason" :label="t('wiki.editor.reason')" required>
          <Textarea v-model="values.reason" :min-rows="2" />
        </FormField>
      </Form>
    </template>
    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">
        {{ t('common.restore') }}
      </Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
  import { Button, Checkbox, Dialog, Form, FormField, Input, Stack, Textarea } from '@hina-ui/vue'
  import { termSchema, type TermValues } from '~/features/workbench/schemas/workbench.schema'
  import type { BackendNovelTerm } from '~/features/workbench/workbench'
  import { getFieldErrors } from '~/utils/api/error'

  const props = defineProps<{ projectId: number; term: BackendNovelTerm | null }>()
  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{ saved: [] }>()
  const { t } = useLocaleText()

  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<TermValues>({ source: '', target: '', note: '', forbidden: false })

  watch(visible, next => {
    if (!next) return
    form.value?.reset()
    values.source = props.term?.source ?? ''
    values.target = props.term?.target ?? ''
    values.note = props.term?.note ?? ''
    values.forbidden = props.term?.forbidden ?? false
  })

  async function onSubmit() {
    if (submitting.value) return
    submitting.value = true
    try {
      const body = {
        source: values.source.trim(),
        target: values.target.trim(),
        note: values.note?.trim() ? values.note.trim() : null,
        forbidden: values.forbidden,
      }
      if (props.term) {
        await hikariRequest('/api/v3/novel-terms/{term_id}', {
          method: 'PATCH',
          path: { term_id: props.term.id },
          body,
        })
      } else {
        await hikariRequest('/api/v3/novel-projects/{project_id}/terms', {
          method: 'POST',
          path: { project_id: props.projectId },
          body,
        })
      }
      visible.value = false
      emit('saved')
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog
    v-model:open="visible"
    :title="term ? t('workbench.glossary.form.edit') : t('workbench.glossary.form.create')"
    size="sm"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="termSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <Stack gap="md">
          <FormField name="source" :label="t('workbench.glossary.form.source')" required>
            <Input v-model="values.source" />
          </FormField>
          <FormField
            name="target"
            :label="
              values.forbidden
                ? t('workbench.glossary.form.forbiddenTarget')
                : t('workbench.glossary.form.target')
            "
            required
          >
            <Input v-model="values.target" />
          </FormField>
          <FormField name="note" :label="t('workbench.glossary.form.note')">
            <Textarea
              v-model="values.note"
              :rows="2"
              :placeholder="t('workbench.glossary.form.notePlaceholder')"
            />
          </FormField>
          <FormField name="forbidden">
            <Checkbox v-model="values.forbidden">{{
              t('workbench.glossary.form.forbidden')
            }}</Checkbox>
          </FormField>
        </Stack>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="visible = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">{{ t('common.save') }}</Button>
    </template>
  </Dialog>
</template>

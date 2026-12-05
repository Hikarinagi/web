<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Input } from '@hina-ui/vue'
  import type { BackendMangaProject } from '~/features/workbench/manga/manga'
  import {
    mangaHintSchema,
    type MangaHintValues,
  } from '~/features/workbench/manga/schemas/manga.schema'
  import { getFieldErrors } from '~/utils/api/error'

  const props = defineProps<{ project: Pick<BackendMangaProject, 'id' | 'hint'> }>()
  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{ saved: [] }>()

  const { t } = useLocaleText()
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<MangaHintValues>({ hint: '' })

  watch(visible, next => {
    if (!next) return
    form.value?.reset()
    values.hint = props.project.hint ?? ''
  })

  async function onSubmit() {
    if (submitting.value) return
    submitting.value = true
    try {
      await hikariRequest('/api/v3/manga-projects/{project_id}', {
        method: 'patch',
        path: { project_id: props.project.id },
        body: { hint: values.hint?.trim() || null },
      })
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
    :title="t('common.contribution.hint')"
    size="sm"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="mangaHintSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField name="hint" :label="t('common.contribution.hint')">
          <Input v-model="values.hint" :placeholder="t('common.contribution.hintPlaceholder')" />
        </FormField>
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

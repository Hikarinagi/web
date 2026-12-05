<script setup lang="ts">
  import {
    Button,
    Checkbox,
    Dialog,
    FileUpload,
    Form,
    FormField,
    SegmentedControl,
    Stack,
    toast,
  } from '@hina-ui/vue'
  import type { BackendMangaProject } from '~/features/workbench/manga/manga'
  import {
    importLabelPlusSchema,
    type ImportLabelPlusValues,
  } from '~/features/workbench/manga/schemas/manga.schema'
  import { getFieldErrors } from '~/utils/api/error'

  const props = defineProps<{ project: BackendMangaProject }>()
  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{ imported: [] }>()

  const { t } = useLocaleText()
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<ImportLabelPlusValues>({ file: null, target: 'source', replace: false })

  const targetOptions = computed(() => [
    { value: 'source', label: t('workbench.manga.labelplus.asSource') },
    ...(props.project.mode === 'TRANSLATION'
      ? [{ value: 'translation', label: t('workbench.manga.labelplus.asTranslation') }]
      : []),
  ])
  const manage = computed(() => props.project.viewer_capabilities.includes('manage'))

  watch(visible, next => {
    if (!next) return
    form.value?.reset()
    values.file = null
    values.target = props.project.mode === 'TRANSLATION' ? 'translation' : 'source'
    values.replace = false
  })

  async function onSubmit() {
    if (!values.file || submitting.value) return
    submitting.value = true
    try {
      const result = await hikariRequest('/api/v3/manga-projects/{project_id}/labelplus', {
        method: 'post',
        path: { project_id: props.project.id },
        body: {
          content: await values.file.text(),
          target: values.target,
          replace: values.replace,
        },
      })
      toast.success(
        result.skipped_pages
          ? t('workbench.manga.labelplus.importedSkipped', {
              pages: result.pages,
              regions: result.regions,
              skipped: result.skipped_pages,
            })
          : t('workbench.manga.labelplus.imported', {
              pages: result.pages,
              regions: result.regions,
            }),
      )
      visible.value = false
      emit('imported')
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
    :title="t('workbench.manga.labelplus.title')"
    size="md"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="importLabelPlusSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <Stack gap="md">
          <FormField
            name="file"
            :label="t('workbench.manga.labelplus.file')"
            :description="t('workbench.manga.labelplus.fileNote')"
            description-placement="control"
            required
          >
            <FileUpload
              v-model="values.file"
              accept=".txt"
              :aria-label="t('workbench.manga.labelplus.pick')"
            />
          </FormField>
          <FormField name="target" :label="t('workbench.manga.labelplus.target')">
            <SegmentedControl v-model="values.target" :options="targetOptions" />
          </FormField>
          <FormField v-if="manage" name="replace">
            <Checkbox v-model="values.replace">
              {{ t('workbench.manga.labelplus.replace') }}
            </Checkbox>
          </FormField>
        </Stack>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="visible = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">
        {{ t('workbench.manga.labelplus.submit') }}
      </Button>
    </template>
  </Dialog>
</template>

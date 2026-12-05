<script setup lang="ts">
  import {
    Button,
    Dialog,
    FileUpload,
    Form,
    FormField,
    Select,
    Textarea,
    toast,
  } from '@hina-ui/vue'
  import {
    EPUB_REPORT_REASON_OPTIONS,
    EPUB_REPORT_REASON_VALUES,
  } from '~/features/light-novel-volume/epub-report'
  import { epubReportSchema } from '~/features/light-novel-volume/schemas/epub-report.schema'
  import { useEpubFeedback } from '~/features/light-novel-volume/useEpubFeedback'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'LightNovelVolumeEpubFeedbackDialog' })
  const props = defineProps<{ volumeId: number }>()
  const visible = defineModel<boolean>('visible', { required: true })

  const { file, submitting, review, status, isTerminal, submit, reset, pause } = useEpubFeedback(
    props.volumeId,
  )

  const { t } = useLocaleText()
  const reasonOptions = computed(() =>
    EPUB_REPORT_REASON_OPTIONS.map(option => ({ ...option, label: t(option.label) })),
  )

  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const values = reactive<{ reason: string | null; description: string }>({
    reason: null,
    description: '',
  })
  const requiresDescription = computed(() => values.reason === 'OTHER')

  function restart() {
    form.value?.reset()
    values.reason = null
    values.description = ''
    reset()
  }

  watch(visible, next => {
    if (next) restart()
    else pause()
  })

  async function onSubmit() {
    const reason = EPUB_REPORT_REASON_VALUES.find(value => value === values.reason)
    if (!reason || submitting.value) return
    try {
      const mode = await submit({ reason, description: values.description })
      if (mode === 'reported') {
        toast.success(t('lightNovelVolume.epub.reported'))
        visible.value = false
      }
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    }
  }

  function close() {
    if (submitting.value) return
    visible.value = false
  }
</script>

<template>
  <Dialog
    v-model:open="visible"
    :title="t('lightNovelVolume.epub.report')"
    size="lg"
    :locked="submitting"
  >
    <template #content>
      <Form
        v-if="!review"
        ref="form"
        :values="values"
        :rules="epubReportSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField name="reason" :label="t('lightNovelVolume.epub.reason')" required>
          <Select
            v-model="values.reason"
            :options="reasonOptions"
            :placeholder="t('lightNovelVolume.epub.reasonPlaceholder')"
          />
        </FormField>

        <FormField
          name="description"
          :label="t('common.supplementNote')"
          :required="requiresDescription"
        >
          <Textarea
            v-model="values.description"
            autosize
            maxlength="500"
            :placeholder="
              requiresDescription
                ? t('lightNovelVolume.epub.descriptionRequired')
                : t('lightNovelVolume.epub.descriptionOptional')
            "
          />
        </FormField>

        <FileUpload v-model="file" accept=".epub,application/epub+zip">
          {{ t('lightNovelVolume.epub.fixHint') }}
        </FileUpload>
      </Form>

      <LightNovelVolumeEpubReviewResult
        v-else
        :review="review"
        :is-terminal="isTerminal"
        :status="status"
        mode="fix"
      />
    </template>

    <template v-if="!review || isTerminal" #footer>
      <template v-if="!review">
        <Button variant="ghost" tone="neutral" :disabled="submitting" @click="close">
          {{ t('common.cancel') }}
        </Button>
        <Button :loading="submitting" @click="form?.submit()">
          {{ file ? t('lightNovelVolume.epub.submitWithFile') : t('lightNovelVolume.epub.submit') }}
        </Button>
      </template>
      <template v-else>
        <Button
          v-if="status === 'REJECTED' || status === 'FAILED'"
          variant="outline"
          tone="neutral"
          @click="restart"
        >
          {{ t('lightNovelVolume.epub.resubmit') }}
        </Button>
        <Button @click="visible = false">{{ t('common.done') }}</Button>
      </template>
    </template>
  </Dialog>
</template>

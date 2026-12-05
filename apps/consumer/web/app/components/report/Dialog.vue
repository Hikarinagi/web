<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Select, Textarea, toast } from '@hina-ui/vue'
  import {
    REPORT_REASON_KEYS,
    REPORT_REASON_VALUES,
    toReportBody,
    type ReportBody,
    type ReportReason,
  } from '~/features/report/report'
  import { reportSchema } from '~/features/report/schemas/report.schema'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'ReportDialog' })

  const props = withDefaults(
    defineProps<{
      title?: string
      submit: (body: ReportBody) => Promise<void>
    }>(),
    { title: undefined },
  )
  const visible = defineModel<boolean>('visible', { required: true })
  const { t } = useLocaleText()
  const reasonOptions = REPORT_REASON_VALUES.map(value => ({
    label: t(REPORT_REASON_KEYS[value]),
    value,
  }))

  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<{ reason: ReportReason | null; description: string }>({
    reason: null,
    description: '',
  })
  const requiresDescription = computed(() => values.reason === 'OTHER')

  watch(visible, next => {
    if (!next) return
    form.value?.reset()
    values.reason = null
    values.description = ''
  })

  async function onSubmit() {
    const reason = values.reason
    if (!reason || submitting.value) return
    submitting.value = true
    try {
      await props.submit(toReportBody({ reason, description: values.description }))
      toast.success(t('report.submitted'))
      visible.value = false
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="visible" :title="title ?? t('report.title')" size="md" :locked="submitting">
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="reportSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField name="reason" :label="t('report.reasonLabel')" required>
          <Select
            v-model="values.reason"
            :options="reasonOptions"
            :placeholder="t('report.reasonPlaceholder')"
          />
        </FormField>

        <FormField
          name="description"
          :label="t('report.descriptionLabel')"
          :required="requiresDescription"
        >
          <Textarea
            v-model="values.description"
            autosize
            maxlength="500"
            :placeholder="
              requiresDescription
                ? t('report.descriptionRequired')
                : t('report.descriptionOptional')
            "
          />
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="visible = false">
        {{ t('common.cancel') }}
      </Button>
      <Button tone="danger" :loading="submitting" @click="form?.submit()">
        {{ t('report.submit') }}
      </Button>
    </template>
  </Dialog>
</template>

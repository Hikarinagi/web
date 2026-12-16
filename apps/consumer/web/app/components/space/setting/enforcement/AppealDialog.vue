<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Textarea, toast } from '@hina-ui/vue'
  import { appealSchema } from '~/features/space/schemas/setting.schema'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'SpaceSettingEnforcementAppealDialog' })

  const props = defineProps<{ enforcementId: number | null }>()
  const emit = defineEmits<{ submitted: [] }>()
  const open = defineModel<boolean>('open', { required: true })

  const { t } = useLocaleText()
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive({ reason: '' })

  watch(open, next => {
    if (!next) return
    form.value?.reset()
    values.reason = ''
  })

  async function onSubmit() {
    if (props.enforcementId === null || submitting.value) return
    submitting.value = true
    try {
      await hikariRequest<'/api/v3/appeals', 'post'>('/api/v3/appeals', {
        method: 'POST',
        body: { enforcement_id: props.enforcementId, reason: values.reason.trim() },
      })
      toast.success(t('space.setting.enforcement.dialog.submitted'))
      open.value = false
      emit('submitted')
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog
    v-model:open="open"
    :title="t('space.setting.enforcement.dialog.title')"
    :description="t('space.setting.enforcement.dialog.description')"
    size="sm"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="appealSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField name="reason" :label="t('space.setting.enforcement.dialog.reason')" required>
          <Textarea
            v-model="values.reason"
            :rows="4"
            autosize
            maxlength="1000"
            :placeholder="t('space.setting.enforcement.dialog.placeholder')"
          />
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">
        {{ t('space.setting.enforcement.dialog.submit') }}
      </Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
  import { Button, Form, FormField, Inline, Stack, Textarea, toast } from '@hina-ui/vue'
  import { appealSchema } from '~/features/space/schemas/setting.schema'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'SpaceSettingEnforcementAppealForm' })

  const props = defineProps<{ enforcementId: number }>()
  const emit = defineEmits<{ submitted: []; cancel: [] }>()

  const { t } = useLocaleText()
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive({ reason: '' })

  async function onSubmit() {
    if (submitting.value) return
    submitting.value = true
    try {
      await hikariRequest<'/api/v3/appeals', 'post'>('/api/v3/appeals', {
        method: 'POST',
        body: { enforcement_id: props.enforcementId, reason: values.reason.trim() },
      })
      toast.success(t('space.setting.enforcement.form.submitted'))
      emit('submitted')
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Stack gap="sm">
    <Form
      ref="form"
      :values="values"
      :rules="appealSchema"
      :disabled="submitting"
      @submit="onSubmit"
    >
      <FormField name="reason" :label="t('space.setting.enforcement.form.reason')" required>
        <Textarea v-model="values.reason" :rows="3" autosize maxlength="1000" />
      </FormField>
    </Form>
    <Inline justify="end" gap="sm">
      <Button
        variant="ghost"
        tone="neutral"
        size="sm"
        :disabled="submitting"
        @click="emit('cancel')"
      >
        {{ t('common.cancel') }}
      </Button>
      <Button size="sm" :loading="submitting" @click="form?.submit()">
        {{ t('space.setting.enforcement.form.submit') }}
      </Button>
    </Inline>
  </Stack>
</template>

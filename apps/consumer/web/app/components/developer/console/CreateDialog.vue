<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Input, RadioGroup } from '@hina-ui/vue'
  import { appFormOf, DEVELOPER_APP_FORMS } from '~/features/developer/appForms'
  import {
    developerAppSchema,
    type DeveloperAppValues,
  } from '~/features/developer/schemas/app.schema'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'DeveloperConsoleCreateDialog' })

  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{
    created: [secret: { client_id: string; client_secret: string | null }]
  }>()

  const { t } = useLocaleText()
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const formOptions = DEVELOPER_APP_FORMS.map(option => ({
    value: option.value,
    label: t(option.label),
    description: t(option.hint),
  }))
  const values = reactive<DeveloperAppValues>({ client_name: '', form: 'server' })
  const submitting = ref(false)

  watch(visible, next => {
    if (!next) return
    form.value?.reset()
    values.client_name = ''
    values.form = 'server'
  })

  async function onSubmit() {
    if (submitting.value) return
    submitting.value = true
    try {
      const shape = appFormOf(values.form)
      const created = await hikariRequest<'/api/v3/user/me/developer/apps', 'post'>(
        '/api/v3/user/me/developer/apps',
        {
          method: 'POST',
          body: {
            client_name: values.client_name,
            client_type: shape.client_type,
            application_type: shape.application_type,
          },
        },
      )
      emit('created', { client_id: created.client_id, client_secret: created.client_secret })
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
    :title="t('developer.console.create')"
    size="lg"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="developerAppSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField name="client_name" :label="t('developer.console.name')" required>
          <Input
            v-model="values.client_name"
            autocomplete="off"
            :placeholder="t('developer.console.namePlaceholder')"
          />
        </FormField>

        <FormField
          name="form"
          :label="t('developer.console.form')"
          required
          :description="t('developer.console.formHint')"
        >
          <RadioGroup v-model="values.form" :options="formOptions" block />
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="visible = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">{{ t('common.create') }}</Button>
    </template>
  </Dialog>
</template>

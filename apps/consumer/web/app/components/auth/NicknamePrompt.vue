<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Input, toast } from '@hina-ui/vue'
  import { nicknameSchema } from '~/features/space/schemas/setting.schema'
  import { getFieldErrors } from '~/utils/api/error'

  const auth = useAuthStore()
  const { t } = useLocaleText()
  const dismissed = useLocalStorage('hikari-nickname-prompt-dismissed', false)
  const open = ref(false)
  const submitting = ref(false)
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const values = reactive({ nickname: '' })

  const needsNickname = computed(() => {
    const u = auth.user
    return !!u && !auth.banned && (!u.nickname || u.nickname === u.name)
  })

  function maybeShow() {
    if (auth.loaded && needsNickname.value && !dismissed.value) open.value = true
  }

  onMounted(maybeShow)
  watch(() => [auth.loaded, auth.user?.id], maybeShow)

  watch(open, next => {
    if (next) return
    dismissed.value = true
    form.value?.reset()
    values.nickname = ''
  })

  async function onSubmit() {
    const u = auth.user
    if (submitting.value || !u) return
    submitting.value = true
    try {
      const updated = await hikariRequest<'/api/v3/user/me', 'patch'>('/api/v3/user/me', {
        method: 'PATCH',
        body: {
          nickname: values.nickname.trim(),
          signature: u.signature ?? null,
          bio: u.bio ?? null,
          avatar_id: u.avatar?.id ?? null,
          head_cover_id: u.head_cover?.id ?? null,
        },
      })
      auth.setUser(updated)
      toast.success(t('auth.nickname.saved'))
      open.value = false
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="open" :title="t('auth.nickname.title')" size="sm" :locked="submitting">
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="nicknameSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField
          name="nickname"
          :label="t('common.nickname')"
          :description="t('auth.nickname.description')"
          description-placement="control"
        >
          <Input
            v-model="values.nickname"
            autocomplete="off"
            maxlength="32"
            :placeholder="t('auth.nickname.placeholder')"
          />
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('auth.nickname.later') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">{{ t('common.save') }}</Button>
    </template>
  </Dialog>
</template>

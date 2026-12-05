<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Inline, Input, Select } from '@hina-ui/vue'
  import { useDebounceFn } from '@vueuse/core'
  import { Check, X } from '@lucide/vue'
  import type { MyEmojiSet } from '~/features/emoji/composables/useMySets'
  import { EMOJI_SET_NAME_REGEX, EMOJI_VISIBILITY_OPTIONS } from '~/features/emoji/constants'
  import { setCreateSchema } from '~/features/emoji/schemas/set-create.schema'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'EmojiSetCreateDialog' })

  const open = defineModel<boolean>('open', { required: true })
  const emit = defineEmits<{ created: [set: MyEmojiSet] }>()

  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<{ name: string; visibility: string | number | null }>({
    name: '',
    visibility: null,
  })

  const { t } = useLocaleText()
  const visibilityOptions = computed(() =>
    EMOJI_VISIBILITY_OPTIONS.map(option => ({ ...option, label: t(option.label) })),
  )

  const nameStatus = ref<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const nameStatusTooltip = computed(() =>
    nameStatus.value === 'available' ? t('emoji.create.available') : t('emoji.create.taken'),
  )

  const checkAvailable = useDebounceFn(async (name: string) => {
    if (!name || !EMOJI_SET_NAME_REGEX.test(name)) {
      nameStatus.value = 'idle'
      return
    }
    nameStatus.value = 'checking'
    try {
      const res = await hikariRequest<'/api/v3/emoji/sets/name-available', 'get'>(
        '/api/v3/emoji/sets/name-available',
        { method: 'get', query: { name }, toast: false },
      )
      nameStatus.value = res.available ? 'available' : 'taken'
    } catch {
      nameStatus.value = 'idle'
    }
  }, 300)

  watch(
    () => values.name,
    value => {
      void checkAvailable(value)
    },
  )

  watch(open, next => {
    if (!next) return
    form.value?.reset()
    values.name = ''
    values.visibility = null
    nameStatus.value = 'idle'
  })

  async function onSubmit() {
    if (submitting.value || nameStatus.value === 'taken') return
    submitting.value = true
    try {
      const created = await hikariRequest<'/api/v3/emoji/sets', 'post'>('/api/v3/emoji/sets', {
        method: 'post',
        body: {
          name: values.name.trim(),
          visibility: values.visibility as 'PUBLIC' | 'PRIVATE',
        },
      })
      open.value = false
      emit('created', created)
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="open" size="lg" :title="t('emoji.create.title')" :locked="submitting">
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="setCreateSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField
          name="name"
          :label="t('common.nameField')"
          :description="t('emoji.create.nameHint')"
          required
        >
          <Input
            v-model="values.name"
            autocomplete="off"
            :loading="nameStatus === 'checking'"
            :placeholder="t('emoji.create.namePlaceholder')"
          >
            <template v-if="nameStatus === 'available' || nameStatus === 'taken'" #trailing>
              <Inline v-tooltip="nameStatusTooltip" as="span" gap="none">
                <Check v-if="nameStatus === 'available'" class="size-4 text-success-text" />
                <X v-else class="size-4 text-danger-text" />
              </Inline>
            </template>
          </Input>
        </FormField>

        <FormField name="visibility" :label="t('common.visibility.label')" required>
          <Select
            v-model="values.visibility"
            :options="visibilityOptions"
            :placeholder="t('common.choose')"
          />
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button
        :loading="submitting"
        :disabled="nameStatus === 'taken' || nameStatus === 'checking'"
        @click="form?.submit()"
      >
        {{ t('common.create') }}
      </Button>
    </template>
  </Dialog>
</template>

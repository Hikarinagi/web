<script setup lang="ts">
  import { Button, Dialog, FileUpload, Form, FormField, Input } from '@hina-ui/vue'
  import { ImagePlus } from '@lucide/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import { EMOJI_MAX_FILE_BYTES } from '~/features/emoji/constants'
  import {
    emojiReplaceImageSchema,
    emojiUploadSchema,
  } from '~/features/emoji/schemas/emoji-upload.schema'
  import { getFieldErrors } from '~/utils/api/error'

  type CreatedEmoji = ApiData<'/api/v3/emoji/sets/{id}/emojis', 'post'>
  type ReplacedEmoji = ApiData<'/api/v3/emoji/sets/{setId}/emojis/{emojiId}/src', 'put'>
  type DoneEmoji = CreatedEmoji | ReplacedEmoji

  defineOptions({ name: 'EmojiUploadDialog' })

  const open = defineModel<boolean>('open', { required: true })
  const props = defineProps<{
    setId: number
    setName: string
    emoji?: { id: number; name: string } | null
  }>()
  const emit = defineEmits<{ done: [emoji: DoneEmoji] }>()

  const { t } = useLocaleText()
  const isReplace = computed(() => !!props.emoji)
  const header = computed(() =>
    props.emoji
      ? t('emoji.upload.replaceTitle', { name: props.emoji.name })
      : t('emoji.upload.title', { name: props.setName }),
  )
  const fileLabel = computed(() =>
    isReplace.value ? t('emoji.upload.newFile') : t('emoji.upload.file'),
  )
  const submitLabel = computed(() =>
    isReplace.value ? t('emoji.upload.replace') : t('common.upload'),
  )
  const schema = computed(() => (isReplace.value ? emojiReplaceImageSchema : emojiUploadSchema))

  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<{ file: File | null; name: string }>({ file: null, name: '' })

  watch(open, next => {
    if (!next) return
    form.value?.reset()
    values.file = null
    values.name = ''
  })

  async function onSubmit() {
    if (submitting.value || !values.file) return
    submitting.value = true
    try {
      const body = new FormData()
      body.append('file', values.file)
      let result: DoneEmoji
      if (props.emoji) {
        result = await hikariRequest('/api/v3/emoji/sets/{setId}/emojis/{emojiId}/src', {
          method: 'put',
          path: { setId: props.setId, emojiId: props.emoji.id },
          body,
        })
      } else {
        body.append('name', values.name.trim())
        result = await hikariRequest('/api/v3/emoji/sets/{id}/emojis', {
          method: 'post',
          path: { id: props.setId },
          body,
        })
      }
      open.value = false
      emit('done', result)
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="open" size="md" :title="header" :locked="submitting">
    <template #content>
      <Form ref="form" :values="values" :rules="schema" :disabled="submitting" @submit="onSubmit">
        <FormField
          name="file"
          :label="fileLabel"
          required
          :description="
            t('emoji.upload.fileHint', { size: Math.round(EMOJI_MAX_FILE_BYTES / 1024) })
          "
        >
          <FileUpload
            v-model="values.file"
            accept="image/webp,image/png,image/jpeg,image/gif"
            :max-size="EMOJI_MAX_FILE_BYTES"
          >
            <template #icon><ImagePlus /></template>
            {{ t('emoji.upload.pick') }}
          </FileUpload>
        </FormField>

        <FormField v-if="!isReplace" name="name" :label="t('common.nameField')" required>
          <Input
            v-model="values.name"
            autocomplete="off"
            :placeholder="t('emoji.upload.namePlaceholder')"
          />
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">{{ submitLabel }}</Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
  import { Alert, Button, Dialog, FileUpload, Progress, Stack, Text, toast } from '@hina-ui/vue'
  import { useMangaEditor } from '~/features/workbench/manga/composables/editor-context'

  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{ uploaded: [] }>()

  const { t } = useLocaleText()
  const files = ref<File[]>([])
  const { uploading, done, total, failed, stopped, upload } = useMangaEditor().upload

  watch(visible, next => {
    if (next && !uploading.value) files.value = []
  })

  async function start() {
    if (!files.value.length) return
    const count = await upload(files.value)
    emit('uploaded')
    if (!failed.value.length) {
      toast.success(t('workbench.manga.upload.uploaded', { count }))
      visible.value = false
    }
  }
</script>

<template>
  <Dialog
    v-model:open="visible"
    :title="t('workbench.manga.upload.title')"
    size="md"
    :locked="uploading"
  >
    <template #content>
      <Stack gap="md">
        <FileUpload
          :model-value="files"
          multiple
          accept="image/*,.zip,.cbz,.epub"
          :disabled="uploading"
          :aria-label="t('workbench.manga.upload.pick')"
          @update:model-value="
            value => (files = Array.isArray(value) ? value : value ? [value] : [])
          "
        />
        <Stack v-if="uploading || total" gap="xs">
          <Progress :value="total ? (done / total) * 100 : 0" />
          <Text size="xs" tone="muted">{{ done }} / {{ total }}</Text>
        </Stack>
        <Alert
          :open="!!stopped"
          tone="danger"
          :closable="false"
          :title="t('workbench.manga.upload.stopped')"
        >
          <Text size="sm">{{ stopped }}</Text>
        </Alert>
        <Alert
          :open="failed.length > 0"
          tone="danger"
          :closable="false"
          :title="
            stopped ? t('workbench.manga.upload.notUploaded') : t('workbench.manga.upload.failed')
          "
        >
          <Text size="sm">{{ failed.join(t('common.listSeparator')) }}</Text>
        </Alert>
      </Stack>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="uploading" @click="visible = false">
        {{ t('common.close') }}
      </Button>
      <Button :loading="uploading" :disabled="!files.length" @click="start">
        {{ t('workbench.manga.upload.start') }}
      </Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
  import {
    Alert,
    Card,
    Empty,
    FileUpload,
    Heading,
    Progress,
    Stack,
    Text,
    toast,
  } from '@hina-ui/vue'
  import { useMangaEditor } from '~/features/workbench/manga/composables/editor-context'
  import type { WorkbenchMangaProjectPageData } from '~~/server/api/pages/create/manga/[id].get'

  const props = defineProps<{ project: WorkbenchMangaProjectPageData['project'] }>()
  const emit = defineEmits<{ uploaded: [] }>()

  const { t } = useLocaleText()
  const { uploading, done, total, failed, stopped, upload } = useMangaEditor().upload
  const manage = computed(
    () =>
      props.project.viewer_capabilities.includes('manage') &&
      ['DRAFT', 'ACTIVE', 'PUBLISHED'].includes(props.project.status),
  )

  async function receive(value: File | File[] | null) {
    const files = Array.isArray(value) ? value : value ? [value] : []
    if (!files.length) return
    const count = await upload(files)
    if (count) {
      toast.success(t('workbench.manga.upload.uploaded', { count }))
      emit('uploaded')
    }
  }
</script>

<template>
  <Card>
    <Stack v-if="manage" gap="lg" align="center" class="py-10">
      <Stack gap="xs" align="center" class="text-center">
        <Heading :level="3" size="md">{{ t('workbench.manga.upload.title') }}</Heading>
        <Text size="sm" tone="muted">{{ t('workbench.manga.upload.formats') }}</Text>
      </Stack>
      <FileUpload
        :model-value="[]"
        multiple
        :list="false"
        accept="image/*,.zip,.cbz,.epub"
        :loading="uploading"
        :aria-label="t('workbench.manga.upload.pick')"
        class="w-full max-w-xl"
        @update:model-value="receive"
      >
        {{ t('workbench.manga.upload.drop') }}
      </FileUpload>
      <Stack v-if="uploading" gap="xs" class="w-full max-w-xl">
        <Progress :value="done" :max="Math.max(total, 1)" size="sm" />
        <Text size="xs" tone="muted" class="tabular-nums">
          {{ t('workbench.manga.upload.progress', { done, total }) }}
        </Text>
      </Stack>
      <Alert
        :open="!!stopped"
        tone="danger"
        :closable="false"
        :title="t('workbench.manga.upload.stopped')"
        class="w-full max-w-xl"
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
        class="w-full max-w-xl"
      >
        <Text size="sm">{{ failed.join(t('common.listSeparator')) }}</Text>
      </Alert>
    </Stack>
    <Empty v-else :title="t('workbench.manga.actions.noPages')" />
  </Card>
</template>

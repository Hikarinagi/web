<script setup lang="ts">
  import { Button, FormField, FormLayout, SegmentedControl } from '@hina-ui/vue'
  import type { useNovelIntake } from '~/features/contribute/useNovelIntake'
  import NovelUpload from '../upload/Novel.vue'
  import StartForm from './StartForm.vue'

  defineProps<{ intake: ReturnType<typeof useNovelIntake>; dragging: boolean }>()

  const { t } = useLocaleText()
  const MODE_OPTIONS = [
    { value: 'EPUB', label: t('common.uploadEpub') },
    { value: 'ENTRY', label: t('common.projectMode.ENTRY') },
    { value: 'TRANSLATION', label: t('common.projectMode.TRANSLATION') },
  ]

  const mode = ref<'EPUB' | 'ENTRY' | 'TRANSLATION'>('EPUB')
  const upload = useTemplateRef<InstanceType<typeof NovelUpload>>('upload')
  const form = useTemplateRef<InstanceType<typeof StartForm>>('form')

  async function receive(files: File[]) {
    mode.value = 'EPUB'
    const target = await until(upload).toBeTruthy({ timeout: 2000 })
    target?.receive(files)
  }

  defineExpose({ receive })
</script>

<template>
  <FormLayout>
    <FormField :label="t('common.type')" required>
      <SegmentedControl v-model="mode" :options="MODE_OPTIONS" />
    </FormField>
    <NovelUpload v-if="mode === 'EPUB'" ref="upload" :intake="intake" :dragging="dragging" />
    <StartForm v-else ref="form" :mode="mode" />
    <Button
      v-if="mode !== 'EPUB'"
      :loading="form?.submitting"
      :disabled="!form?.ready"
      @click="form?.submit()"
    >
      {{ t('common.start') }}
    </Button>
  </FormLayout>
</template>

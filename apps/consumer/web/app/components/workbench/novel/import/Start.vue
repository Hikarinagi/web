<script setup lang="ts">
  import { Button, Card, Empty, FileUpload, Heading, Inline, Stack, Text } from '@hina-ui/vue'
  import type { NovelImportDraft } from '~/features/workbench/workbench'
  import type { WorkbenchProjectPageData } from '~~/server/api/pages/create/projects/[id].get'

  const props = defineProps<{ project: WorkbenchProjectPageData['project']; hasEpub: boolean }>()
  const emit = defineEmits<{ preview: [draft: NovelImportDraft]; created: [] }>()
  const { t } = useLocaleText()

  const busy = ref(false)
  const blankOpen = ref(false)
  const translation = computed(() => props.project.mode === 'TRANSLATION')
  const intro = computed(
    () =>
      `${translation.value ? t('workbench.novel.import.epubIntro') : ''}${t('workbench.novel.import.txtIntro')}`,
  )
  const manage = computed(
    () =>
      props.project.viewer_capabilities.includes('manage') &&
      ['DRAFT', 'ACTIVE', 'PUBLISHED'].includes(props.project.status),
  )

  async function load(file: File | null) {
    if (busy.value) return
    busy.value = true
    try {
      const path = { project_id: props.project.id }
      if (file) {
        const body = new FormData()
        body.append('file', file)
        const preview = await hikariRequest('/api/v3/novel-projects/{project_id}/import/preview', {
          method: 'POST',
          path,
          body,
        })
        emit('preview', { preview, file, name: file.name })
      } else {
        const preview = await hikariRequest(
          '/api/v3/novel-projects/{project_id}/import/current/preview',
          { path },
        )
        emit('preview', { preview, file: null, name: t('workbench.novel.import.current') })
      }
    } finally {
      busy.value = false
    }
  }

  function pick(value: File | File[] | null) {
    const file = Array.isArray(value) ? value[0] : value
    if (file) void load(file)
  }
</script>

<template>
  <Card>
    <Stack v-if="manage" gap="lg" align="center" class="py-10">
      <Stack gap="xs" align="center" class="text-center">
        <Heading :level="3" size="md">
          {{ translation ? t('workbench.novel.importSource') : t('workbench.novel.importText') }}
        </Heading>
        <Text size="sm" tone="muted" class="max-w-2xl">{{ intro }}</Text>
      </Stack>
      <FileUpload
        :model-value="null"
        :list="false"
        accept=".epub,.txt"
        :loading="busy"
        :aria-label="t('workbench.novel.import.pickBook')"
        class="w-full max-w-xl"
        @update:model-value="pick"
      >
        {{ t('workbench.novel.import.drop') }}
      </FileUpload>
      <Inline v-if="!translation" gap="sm" justify="center">
        <Button v-if="hasEpub" variant="soft" :disabled="busy" @click="load(null)">
          {{ t('workbench.novel.import.fromSite') }}
        </Button>
        <Button variant="outline" tone="neutral" :disabled="busy" @click="blankOpen = true">
          {{ t('workbench.novel.import.manual') }}
        </Button>
      </Inline>
    </Stack>
    <Empty v-else :title="t('workbench.novel.noText')" />
    <WorkbenchChapterFormDialog
      v-model:visible="blankOpen"
      :project-id="project.id"
      :chapter="null"
      @saved="emit('created')"
    />
  </Card>
</template>

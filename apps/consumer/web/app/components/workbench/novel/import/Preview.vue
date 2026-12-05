<script setup lang="ts">
  import {
    Button,
    Checkbox,
    Inline,
    Splitter,
    SplitterHandle,
    SplitterPanel,
    Stack,
    Text,
    toast,
  } from '@hina-ui/vue'
  import { useMediaQuery } from '@vueuse/core'
  import { useImportOutline } from '~/features/workbench/composables/useImportOutline'
  import type { BackendNovelProject, NovelImportDraft } from '~/features/workbench/workbench'

  const props = defineProps<{
    project: BackendNovelProject
    draft: NovelImportDraft
    existing: number
  }>()
  const emit = defineEmits<{ cancel: []; imported: [] }>()
  const { t } = useLocaleText()

  const { confirm } = useHikariConfirm()
  const layout =
    props.project.mode === 'TRANSLATION' &&
    !(props.draft.file?.name.toLowerCase().endsWith('.txt') ?? false)
  const layoutNote = `${t('workbench.novel.import.excluded')}${props.existing ? t('workbench.novel.import.replaceNote') : ''}`
  const outline = useImportOutline(props.draft.preview, layout)
  const { chapters, current, stats, total, payload } = outline
  const chapter = computed(() => chapters.value[current.value])
  const replace = ref(false)
  const wide = useMediaQuery('(min-width: 1024px)', { ssrWidth: 1440 })
  const submitting = ref(false)

  async function run() {
    submitting.value = true
    try {
      const path = { project_id: props.project.id }
      const chosen = { replace: replace.value, chapters: payload.value }
      let result
      if (props.draft.file) {
        const body = new FormData()
        body.append('file', props.draft.file)
        body.append('replace', String(chosen.replace))
        body.append('chapters', JSON.stringify(chosen.chapters))
        result = await hikariRequest('/api/v3/novel-projects/{project_id}/import', {
          method: 'POST',
          path,
          body,
        })
      } else {
        result = await hikariRequest('/api/v3/novel-projects/{project_id}/import/current', {
          method: 'POST',
          path,
          body: chosen,
        })
      }
      const kept = result.kept ? t('workbench.novel.import.kept', { count: result.kept }) : ''
      toast.success(
        t('workbench.novel.import.imported', {
          chapters: result.chapters,
          segments: result.segments,
          images: result.images,
          kept,
        }),
      )
      emit('imported')
    } finally {
      submitting.value = false
    }
  }

  function submit() {
    if (submitting.value || !payload.value.length) return
    if (layout && props.existing) {
      confirm({
        title: t('workbench.novel.import.reimportTitle'),
        description: t('workbench.novel.import.reimportConfirm', {
          existing: props.existing,
          chapters: total.value.chapters,
        }),
        confirmText: t('workbench.novel.menu.reimport'),
        cancelText: t('common.cancel'),
        tone: 'danger',
        onConfirm: run,
      })
      return
    }
    if (!replace.value) return void run()
    confirm({
      title: t('workbench.novel.import.replaceTitle'),
      description: t('workbench.novel.import.replaceConfirm', {
        existing: props.existing,
        chapters: total.value.chapters,
      }),
      confirmText: t('workbench.novel.import.replaceAction'),
      cancelText: t('common.cancel'),
      tone: 'danger',
      onConfirm: run,
    })
  }
</script>

<template>
  <Stack gap="none" class="min-h-0">
    <Inline
      gap="md"
      align="center"
      :wrap="false"
      class="min-h-14 shrink-0 border-b border-line bg-surface px-5 py-2"
    >
      <Stack gap="none" class="min-w-0">
        <Text size="sm" weight="semibold" truncate>
          {{ t('workbench.novel.import.previewTitle', { name: draft.name }) }}
        </Text>
        <Text size="xs" tone="muted" class="tabular-nums">
          {{
            t('workbench.novel.import.summary', {
              chapters: total.chapters,
              texts: total.texts,
              images: total.images,
            })
          }}
        </Text>
        <Text v-if="layout" size="xs" tone="muted">{{ layoutNote }}</Text>
      </Stack>
      <Inline gap="sm" align="center" justify="end" :wrap="false" class="flex-1">
        <Checkbox v-if="existing && !layout" v-model="replace" size="sm" :disabled="submitting">
          {{ t('workbench.novel.import.replaceExisting', { existing }) }}
        </Checkbox>
        <Button
          size="sm"
          variant="ghost"
          tone="neutral"
          :disabled="submitting"
          class="max-md:hidden"
          @click="outline.reset()"
        >
          {{ t('workbench.novel.import.reset') }}
        </Button>
        <Button
          size="sm"
          variant="outline"
          tone="neutral"
          :disabled="submitting"
          @click="emit('cancel')"
        >
          {{ t('common.cancel') }}
        </Button>
        <Button size="sm" :loading="submitting" :disabled="!payload.length" @click="submit">
          {{ t('workbench.importAction') }}
        </Button>
      </Inline>
    </Inline>
    <Splitter
      :key="String(wide)"
      :direction="wide ? 'horizontal' : 'vertical'"
      :auto-save-id="wide ? 'workbench-novel-import' : 'workbench-novel-import-narrow'"
      class="min-h-0 flex-1"
    >
      <SplitterPanel :default-size="wide ? 26 : 35" :min-size="16" :max-size="wide ? 40 : 60">
        <WorkbenchNovelImportOutline
          :chapters="chapters"
          :stats="stats"
          :current="current"
          :class="wide ? 'border-r border-line' : 'border-b border-line'"
          @select="current = $event"
          @toggle="outline.toggle"
        />
      </SplitterPanel>
      <SplitterHandle :label="t('workbench.novel.editor.resize')" />
      <SplitterPanel :default-size="wide ? 74 : 65">
        <WorkbenchNovelImportChapter
          v-if="chapter"
          :key="chapter.from"
          :blocks="draft.preview.blocks"
          :chapter="chapter"
          :first="current === 0"
          :stats="stats[current] ?? { texts: 0, images: 0 }"
          :can-split="outline.canSplit"
          :lang="project.source_lang ?? undefined"
          :tagged="project.mode === 'TRANSLATION'"
          @split="outline.split"
          @merge="outline.mergeUp(current)"
          @rename="title => outline.rename(current, title)"
          @toggle="value => outline.toggle(current, value)"
        />
      </SplitterPanel>
    </Splitter>
  </Stack>
</template>

<script setup lang="ts">
  import { Inline } from '@hina-ui/vue'
  import { useMangaEditor } from '~/features/workbench/manga/composables/editor-context'
  import { mangaGuide } from '~/features/workbench/manga/guide'
  import { projectEpisode } from '~/features/workbench/manga/series'
  import type {
    BackendMangaPage,
    BackendMangaProject,
    BackendMangaTask,
  } from '~/features/workbench/manga/manga'

  const props = defineProps<{
    project: BackendMangaProject
    pages: BackendMangaPage[]
    tasks: BackendMangaTask[]
  }>()
  const emit = defineEmits<{ changed: []; manage: [action: string] }>()

  const { t } = useLocaleText()
  const { uploading } = useMangaEditor().upload
  const translation = computed(() => props.project.mode === 'TRANSLATION')
  const guide = computed(() => mangaGuide()[props.project.mode])
  const blocker = computed(() => {
    if (uploading.value) return t('workbench.manga.actions.uploading')
    if (!props.pages.length) return t('workbench.manga.actions.noPages')
    if (props.tasks.some(task => task.status === 'PENDING' || task.status === 'RUNNING')) {
      return t('workbench.manga.actions.tasks')
    }
    const missing = props.pages.filter(page => !page.rendered_url).length
    return translation.value && missing > 0
      ? t('workbench.manga.actions.unrendered', { count: missing })
      : ''
  })
  const submitHint = computed(() =>
    props.project.placement_complete && props.project.replaces
      ? t('workbench.manga.actions.replaces', {
          episode: projectEpisode(props.project),
          count: props.project.replaces.page_count,
        })
      : undefined,
  )
</script>

<template>
  <Inline gap="xs" align="center" :wrap="false" class="shrink-0">
    <Question :title="t('workbench.guide.title')" size="lg" :aria-label="t('workbench.guide.view')">
      <WorkbenchGuide :sections="guide" />
    </Question>
    <WorkbenchMangaPageTaskMenu
      v-if="translation && pages.length"
      :project="project"
      :pages="pages"
      class="@max-3xl:hidden"
      @queued="emit('changed')"
    />
    <WorkbenchSubmitActions
      kind="manga"
      :project="project"
      :blocker="blocker"
      :submit-hint="submitHint"
      @changed="emit('changed')"
    />
    <WorkbenchMangaShellMenu :project="project" @select="emit('manage', $event)" />
  </Inline>
</template>

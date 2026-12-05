<script setup lang="ts">
  import { toast } from '@hina-ui/vue'
  import type { BackendMangaProject } from '~/features/workbench/manga/manga'

  const props = defineProps<{ project: BackendMangaProject }>()
  const emit = defineEmits<{ refresh: []; regions: [] }>()

  const { confirm } = useHikariConfirm()
  const { t } = useLocaleText()
  const membersOpen = ref(false)
  const hintOpen = ref(false)
  const chapterOpen = ref(false)
  const importOpen = ref(false)
  const uploadOpen = ref(false)

  async function exportLabelPlus(content: 'source' | 'translation') {
    const file = await hikariRequest('/api/v3/manga-projects/{project_id}/labelplus', {
      path: { project_id: props.project.id },
      query: { content },
    })
    const url = URL.createObjectURL(new Blob([file.content], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = file.filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  async function archive() {
    await hikariRequest('/api/v3/manga-projects/{project_id}/archive', {
      method: 'post',
      path: { project_id: props.project.id },
    })
    toast.success(t('workbench.manga.manage.archived'))
    emit('refresh')
  }

  function open(action: string) {
    if (action === 'upload') uploadOpen.value = true
    else if (action === 'hint') hintOpen.value = true
    else if (action === 'chapter-info') chapterOpen.value = true
    else if (action === 'series-info')
      void navigateTo(`/create/edit/manga/${props.project.series.id}`, {
        open: { target: '_blank' },
      })
    else if (action === 'collaborators') membersOpen.value = true
    else if (action === 'labelplus-import') importOpen.value = true
    else if (action === 'labelplus-source') void exportLabelPlus('source')
    else if (action === 'labelplus-translation') void exportLabelPlus('translation')
    else if (action === 'view') void navigateTo(`/mangas/${props.project.series.id}`)
    else if (action === 'current' && props.project.chapter) {
      void navigateTo(`/mangas/${props.project.series.id}/read/${props.project.chapter.id}`, {
        open: { target: '_blank' },
      })
    } else if (action === 'archive') {
      confirm({
        title: t('workbench.manga.manage.archive'),
        description: t('workbench.manga.manage.archiveNote'),
        confirmText: t('workbench.manga.manage.archive'),
        cancelText: t('common.cancel'),
        tone: 'danger',
        onConfirm: archive,
      })
    }
  }

  defineExpose({ open })
</script>

<template>
  <WorkbenchMemberDialog v-model:open="membersOpen" kind="manga" :project="project" />
  <WorkbenchMangaProjectHintDialog
    v-model:visible="hintOpen"
    :project="project"
    @saved="emit('refresh')"
  />
  <MangaChapterEditDialog
    v-model:visible="chapterOpen"
    :series-id="project.series.id"
    :chapter="project.chapter"
    @saved="emit('refresh')"
  />
  <WorkbenchMangaLabelplusImportDialog
    v-model:visible="importOpen"
    :project="project"
    @imported="
      () => {
        emit('refresh')
        emit('regions')
      }
    "
  />
  <WorkbenchMangaPageUploadDialog v-model:visible="uploadOpen" @uploaded="emit('refresh')" />
</template>

<script setup lang="ts">
  import {
    Button,
    DisclosureIcon,
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuSeparator,
    toast,
  } from '@hina-ui/vue'
  import {
    Eraser,
    Languages,
    ScanText,
    Sparkles,
    SquareDashedMousePointer,
    Stamp,
    Wand2,
  } from '@lucide/vue'
  import type { BackendMangaPage, BackendMangaProject } from '~/features/workbench/manga/manga'
  import { typesetRegions, uploadRendered } from '~/features/workbench/manga/render'

  const props = defineProps<{
    project: BackendMangaProject
    pageIds?: number[]
    pages?: BackendMangaPage[]
  }>()
  const emit = defineEmits<{ queued: [] }>()
  defineOptions({ inheritAttrs: false })
  const { t } = useLocaleText()

  const busy = ref(false)
  const progress = ref<{ done: number; total: number } | null>(null)
  const aiOpen = ref(false)
  const aiTask = ref<{ kind: 'DETECT' | 'OCR' | 'TRANSLATE'; follow: boolean }>({
    kind: 'DETECT',
    follow: false,
  })
  const pageCount = computed(() => props.pageIds?.length ?? props.pages?.length ?? 0)
  const can = (capability: BackendMangaProject['viewer_capabilities'][number]) =>
    props.project.viewer_capabilities.includes(capability)
  const editable = computed(() => ['DRAFT', 'ACTIVE', 'PUBLISHED'].includes(props.project.status))
  const translation = computed(() => props.project.mode === 'TRANSLATION')
  const scope = computed(() =>
    props.pageIds
      ? t('workbench.manga.taskMenu.scopePage')
      : t('workbench.manga.taskMenu.scopeAll'),
  )
  const items = computed(() =>
    [
      { kind: 'DETECT' as const, icon: SquareDashedMousePointer, show: can('label') },
      { kind: 'OCR' as const, icon: ScanText, show: can('label') },
      { kind: 'TRANSLATE' as const, icon: Languages, show: can('translate') && translation.value },
      { kind: 'INPAINT' as const, icon: Eraser, show: can('redraw') },
    ].filter(item => item.show),
  )
  const renderable = computed(() =>
    (props.pages ?? []).filter(
      page => !page.rendered_url && (!page.region_count || page.done_count === page.region_count),
    ),
  )

  async function run(kind: 'DETECT' | 'OCR' | 'TRANSLATE' | 'INPAINT', follow = false) {
    if (busy.value) return
    const viaModel = follow || kind === 'TRANSLATE' || props.project.source_lang !== 'ja'
    if (kind !== 'INPAINT' && viaModel) {
      aiTask.value = { kind, follow }
      aiOpen.value = true
      return
    }
    busy.value = true
    try {
      await hikariRequest('/api/v3/manga-projects/{project_id}/tasks', {
        method: 'post',
        path: { project_id: props.project.id },
        body: { kind, page_ids: props.pageIds },
      })
      toast.success(t('workbench.manga.ai.queued', { title: t(`workbench.manga.task.${kind}`) }))
      emit('queued')
    } finally {
      busy.value = false
    }
  }

  async function renderAll() {
    if (busy.value || !renderable.value.length) return
    busy.value = true
    const targets = renderable.value
    progress.value = { done: 0, total: targets.length }
    let failed = 0
    try {
      for (const page of targets) {
        const regions = await hikariRequest('/api/v3/manga-project-pages/{page_id}/regions', {
          path: { page_id: page.id },
          toast: false,
        })
        try {
          await uploadRendered(page, typesetRegions(regions, props.project.mode))
        } catch (error) {
          if (!(error instanceof DOMException)) throw error
          failed++
        }
        progress.value.done++
      }
      toast.success(t('workbench.manga.taskMenu.rendered', { count: targets.length - failed }))
      if (failed) toast.danger(t('workbench.manga.taskMenu.unreadable', { count: failed }))
      emit('queued')
    } finally {
      busy.value = false
      progress.value = null
    }
  }
</script>

<template>
  <DropdownMenu
    v-if="editable && items.length"
    v-bind="$attrs"
    :label="t('workbench.manga.taskMenu.label')"
    align="end"
  >
    <Button size="sm" variant="soft" :loading="busy">
      <template #icon><Wand2 /></template>
      {{
        progress
          ? t('workbench.manga.taskMenu.progress', { done: progress.done, total: progress.total })
          : pageIds
            ? t('workbench.manga.taskMenu.thisPage')
            : t('workbench.manga.taskMenu.label')
      }}
      <template #trailing><DisclosureIcon /></template>
    </Button>
    <template #content>
      <template v-if="translation && can('label')">
        <DropdownMenuItem @select="run('DETECT', true)">
          <template #icon><Sparkles /></template>
          {{ t('workbench.manga.ai.all') }}{{ scope }}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
      </template>
      <DropdownMenuItem v-for="item in items" :key="item.kind" @select="run(item.kind)">
        <template #icon><component :is="item.icon" /></template>
        {{ t(`workbench.manga.task.${item.kind}`) }}{{ scope }}
      </DropdownMenuItem>
      <template v-if="pages && translation && can('typeset')">
        <DropdownMenuSeparator />
        <DropdownMenuItem :disabled="!renderable.length" @select="renderAll">
          <template #icon><Stamp /></template>
          {{ t('workbench.manga.taskMenu.renderAll') }}
        </DropdownMenuItem>
      </template>
    </template>
  </DropdownMenu>
  <WorkbenchMangaPageAiDialog
    v-model:open="aiOpen"
    :project="project"
    :page-ids="pageIds"
    :page-count="pageCount"
    :kind="aiTask.kind"
    :follow="aiTask.follow"
    @queued="emit('queued')"
  />
</template>

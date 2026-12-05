<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, IconButton } from '@hina-ui/vue'
  import {
    Archive,
    BookOpen,
    Ellipsis,
    FileDown,
    FileUp,
    ImageUp,
    Pencil,
    Users,
  } from '@lucide/vue'
  import type { WorkbenchMangaProjectPageData } from '~~/server/api/pages/create/manga/[id].get'

  const props = defineProps<{ project: WorkbenchMangaProjectPageData['project'] }>()
  const emit = defineEmits<{ select: [action: string] }>()
  const { t } = useLocaleText()

  const editable = computed(() => ['DRAFT', 'ACTIVE', 'PUBLISHED'].includes(props.project.status))
  const can = (capability: string) =>
    (props.project.viewer_capabilities as readonly string[]).includes(capability)
  const owner = computed(() => props.project.viewer_role === 'OWNER')
  const translation = computed(() => props.project.mode === 'TRANSLATION')
  const wholeVolume = computed(() => props.project.chapter?.chapter_type === 'VOLUME')
</script>

<template>
  <DropdownMenu :label="t('common.more')" align="end">
    <IconButton :label="t('common.more')" size="sm" variant="ghost" tone="neutral">
      <Ellipsis />
    </IconButton>
    <template #content>
      <DropdownMenuItem v-if="editable && can('manage')" @select="emit('select', 'upload')">
        <template #icon><ImageUp /></template>
        {{ t('workbench.manga.upload.title') }}
      </DropdownMenuItem>
      <DropdownMenuItem
        v-if="editable && can('manage') && project.status !== 'PUBLISHED'"
        @select="emit('select', 'hint')"
      >
        <template #icon><Pencil /></template>
        {{ t('workbench.manga.menu.hint') }}
      </DropdownMenuItem>
      <DropdownMenuItem
        v-else-if="editable && can('manage') && project.chapter"
        @select="emit('select', 'chapter-info')"
      >
        <template #icon><Pencil /></template>
        {{ wholeVolume ? t('common.editVolumeInfo') : t('common.editChapterInfo') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="emit('select', 'series-info')">
        <template #icon><Pencil /></template>
        {{ t('workbench.manga.menu.editSeries') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-if="project.viewer_role" @select="emit('select', 'collaborators')">
        <template #icon><Users /></template>
        {{ t('workbench.manga.menu.collaborators') }}
      </DropdownMenuItem>
      <template v-if="translation">
        <DropdownMenuSeparator />
        <DropdownMenuItem
          v-if="editable && can('label')"
          @select="emit('select', 'labelplus-import')"
        >
          <template #icon><FileUp /></template>
          {{ t('workbench.manga.labelplus.title') }}
        </DropdownMenuItem>
        <DropdownMenuItem @select="emit('select', 'labelplus-source')">
          <template #icon><FileDown /></template>
          {{ t('workbench.manga.menu.exportSource') }}
        </DropdownMenuItem>
        <DropdownMenuItem @select="emit('select', 'labelplus-translation')">
          <template #icon><FileDown /></template>
          {{ t('workbench.manga.menu.exportTranslation') }}
        </DropdownMenuItem>
      </template>
      <DropdownMenuItem v-if="project.status === 'PUBLISHED'" @select="emit('select', 'view')">
        <template #icon><BookOpen /></template>
        {{ t('workbench.manga.menu.view') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-else-if="project.replaces" @select="emit('select', 'current')">
        <template #icon><BookOpen /></template>
        {{ t('workbench.manga.menu.current') }}
      </DropdownMenuItem>
      <template v-if="owner && editable">
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger" @select="emit('select', 'archive')">
          <template #icon><Archive /></template>
          {{ t('workbench.manga.manage.archive') }}
        </DropdownMenuItem>
      </template>
    </template>
  </DropdownMenu>
</template>

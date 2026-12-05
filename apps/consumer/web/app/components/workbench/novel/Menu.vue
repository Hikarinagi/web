<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, IconButton } from '@hina-ui/vue'
  import {
    Archive,
    BookOpen,
    Ellipsis,
    FileUp,
    NotebookPen,
    Pencil,
    ScrollText,
    Sparkles,
    Users,
  } from '@lucide/vue'
  import type { WorkbenchProjectPageData } from '~~/server/api/pages/create/projects/[id].get'

  const props = defineProps<{
    project: WorkbenchProjectPageData['project']
    glossary?: boolean
    ai?: boolean
  }>()
  const emit = defineEmits<{ select: [action: string] }>()
  const { t } = useLocaleText()

  const editable = computed(() => ['DRAFT', 'ACTIVE', 'PUBLISHED'].includes(props.project.status))
  const manage = computed(() => props.project.viewer_capabilities.includes('manage'))
  const owner = computed(() => props.project.viewer_role === 'OWNER')
</script>

<template>
  <DropdownMenu :label="t('common.more')" align="end">
    <IconButton :label="t('common.more')" size="sm" variant="ghost" tone="neutral">
      <Ellipsis />
    </IconButton>
    <template #content>
      <template v-if="glossary || ai">
        <DropdownMenuItem v-if="glossary" @select="emit('select', 'glossary')">
          <template #icon><NotebookPen /></template>
          {{ t('workbench.glossary.title') }}
        </DropdownMenuItem>
        <DropdownMenuItem v-if="ai" @select="emit('select', 'ai')">
          <template #icon><Sparkles /></template>
          {{ t('workbench.ai.translate') }}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
      </template>
      <DropdownMenuItem @select="emit('select', 'volume-info')">
        <template #icon><Pencil /></template>
        {{ t('workbench.novel.menu.volumeInfo') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="emit('select', 'series-info')">
        <template #icon><Pencil /></template>
        {{ t('workbench.novel.menu.seriesInfo') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-if="project.viewer_role" @select="emit('select', 'collaborators')">
        <template #icon><Users /></template>
        {{ t('workbench.member.title') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-if="project.viewer_role" @select="emit('select', 'credits')">
        <template #icon><ScrollText /></template>
        {{ t('common.credits') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-if="manage && editable" @select="emit('select', 'import')">
        <template #icon><FileUp /></template>
        {{ t('workbench.novel.menu.reimport') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-if="project.status === 'PUBLISHED'" @select="emit('select', 'view')">
        <template #icon><BookOpen /></template>
        {{ t('workbench.novel.menu.view') }}
      </DropdownMenuItem>
      <template v-if="owner && editable">
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger" @select="emit('select', 'archive')">
          <template #icon><Archive /></template>
          {{ t('workbench.novel.manage.archive') }}
        </DropdownMenuItem>
      </template>
    </template>
  </DropdownMenu>
</template>

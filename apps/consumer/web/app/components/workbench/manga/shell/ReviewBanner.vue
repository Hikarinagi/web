<script setup lang="ts">
  import { Alert, Button, Checkbox, Inline, ScrollArea, Stack, Text } from '@hina-ui/vue'
  import type { WorkbenchMangaProjectPageData } from '~~/server/api/pages/create/manga/[id].get'

  type Note = NonNullable<WorkbenchMangaProjectPageData['review']>['notes'][number]

  const props = defineProps<{
    project: WorkbenchMangaProjectPageData['project']
    review: WorkbenchMangaProjectPageData['review']
    pages: WorkbenchMangaProjectPageData['pages']
  }>()
  const emit = defineEmits<{ jump: [note: Note] }>()
  const { t } = useLocaleText()

  const member = computed(() => !!props.project.viewer_role)
  const resolvable = computed(() => props.project.viewer_capabilities.includes('translate'))
  const rejected = computed(
    () => member.value && props.project.status !== 'REVIEW' && props.review?.status === 'REJECTED',
  )
  const notes = ref<Note[]>(props.review?.notes ?? [])
  watch(
    () => props.review?.notes,
    value => {
      notes.value = value ?? []
    },
  )
  const resolved = computed(() => notes.value.filter(note => note.resolved_at).length)
  const pageNumber = (id: number) => props.pages.findIndex(page => page.id === id) + 1

  async function toggle(note: Note, value: boolean) {
    const next = await hikariRequest('/api/v3/manga-project-notes/{note_id}/resolved', {
      method: 'put',
      path: { note_id: note.id },
      body: { resolved: value },
    })
    notes.value = notes.value.map(item => (item.id === note.id ? next : item))
  }
</script>

<template>
  <Alert :open="member && project.status === 'REVIEW'" tone="info" :closable="false">
    {{ t('workbench.manga.review.locked') }}
  </Alert>
  <WorkbenchMangaShellPlacement :project="project" />
  <Alert
    :open="rejected"
    tone="warning"
    :closable="false"
    :title="t('workbench.manga.review.rejected')"
  >
    <Stack gap="sm">
      <Text v-for="reason in review?.reasons ?? []" :key="reason" size="sm">{{ reason }}</Text>
      <template v-if="notes.length">
        <Text size="xs" tone="muted">
          {{ t('workbench.manga.review.resolved', { resolved, total: notes.length }) }}
        </Text>
        <ScrollArea class="max-h-40">
          <Stack gap="xs">
            <Inline v-for="note in notes" :key="note.id" gap="sm" align="center" :wrap="false">
              <Checkbox
                :model-value="!!note.resolved_at"
                :disabled="!resolvable"
                :aria-label="t('workbench.manga.review.markResolved')"
                @update:model-value="value => toggle(note, !!value)"
              />
              <Text size="xs" tone="muted" class="shrink-0 tabular-nums">
                {{ t('common.pageNumber', { page: pageNumber(note.page_id) }) }}
              </Text>
              <Text
                size="sm"
                truncate
                :class="cn('min-w-0 flex-1', note.resolved_at && 'text-muted line-through')"
              >
                {{ note.content }}
              </Text>
              <Button variant="link" size="sm" class="shrink-0" @click="emit('jump', note)">
                {{ t('workbench.manga.review.jump') }}
              </Button>
            </Inline>
          </Stack>
        </ScrollArea>
      </template>
    </Stack>
  </Alert>
</template>

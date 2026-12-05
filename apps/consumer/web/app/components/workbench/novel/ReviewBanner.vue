<script setup lang="ts">
  import { Alert, Button, Checkbox, Inline, ScrollArea, Stack, Text } from '@hina-ui/vue'
  import type { WorkbenchProjectPageData } from '~~/server/api/pages/create/projects/[id].get'

  type Note = NonNullable<WorkbenchProjectPageData['review']>['notes'][number]

  const props = defineProps<{
    project: WorkbenchProjectPageData['project']
    review: WorkbenchProjectPageData['review']
    chapters: WorkbenchProjectPageData['chapters']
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
  const chapterTitle = (id: number) => props.chapters.find(item => item.id === id)?.title ?? ''

  async function toggle(note: Note, value: boolean) {
    const next = await hikariRequest('/api/v3/novel-notes/{note_id}/resolved', {
      method: 'put',
      path: { note_id: note.id },
      body: { resolved: value },
    })
    notes.value = notes.value.map(item => (item.id === note.id ? next : item))
  }
</script>

<template>
  <Alert
    :open="member && project.status === 'REVIEW'"
    tone="info"
    :closable="false"
    class="m-4 mb-0"
  >
    {{ t('workbench.novel.review.inReview') }}
  </Alert>
  <Alert
    :open="rejected"
    tone="warning"
    :closable="false"
    :title="t('workbench.novel.review.rejected')"
    class="m-4 mb-0"
  >
    <Stack gap="sm">
      <Text v-if="review?.reasons.length" size="sm">
        {{ review.reasons.join(t('common.clauseSeparator')) }}
      </Text>
      <template v-if="notes.length">
        <Text size="xs" tone="muted">
          {{ t('workbench.novel.review.resolved', { resolved, total: notes.length }) }}
        </Text>
        <ScrollArea class="max-h-40">
          <Stack gap="xs">
            <Inline v-for="note in notes" :key="note.id" gap="sm" align="center" :wrap="false">
              <Checkbox
                :model-value="!!note.resolved_at"
                :disabled="!resolvable"
                :aria-label="t('workbench.novel.review.markResolved')"
                @update:model-value="value => toggle(note, !!value)"
              />
              <Text size="xs" tone="muted" class="shrink-0">
                {{ chapterTitle(note.segment.chapter_id) }}
              </Text>
              <Text
                size="sm"
                truncate
                :class="cn('min-w-0 flex-1', note.resolved_at && 'text-muted line-through')"
              >
                {{ note.content }}
              </Text>
              <Button variant="link" size="sm" class="shrink-0" @click="emit('jump', note)">
                {{ t('workbench.novel.review.jump') }}
              </Button>
            </Inline>
          </Stack>
        </ScrollArea>
      </template>
    </Stack>
  </Alert>
</template>

<script setup lang="ts">
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import { Button, Card, Dialog, Heading, Skeleton, Stack, Text, toast } from '@hina-ui/vue'
  import { shownEntries } from '~/features/wiki/changes'
  import { refusalText } from '~/features/wiki/editor/issues'
  import type { ChangePageData } from '~~/server/api/pages/create/wiki/changes/[id].get'

  defineOptions({ name: 'WikiChangesUndo' })

  const props = defineProps<{
    edit: ChangePageData['edit']
    names: ChangePageData['names']
    entry?: number
  }>()
  const emit = defineEmits<{ done: [] }>()
  const open = defineModel<boolean>('open', { required: true })
  const { t } = useLocaleText()

  const plan = shallowRef<ApiData<'/api/v3/wiki/edits/{id}/revert', 'get'> | null>(null)
  const submitting = ref(false)
  const bus = useWikiSavedBus()
  const parts = computed(() =>
    shownEntries(props.edit.entries.map(part => ({ ...part, type: part.entry.type }))).filter(
      part =>
        part.comparison && !part.reverted_at && (!props.entry || part.entry.id === props.entry),
    ),
  )
  const rest = computed(() =>
    props.entry ? 0 : props.edit.entry_count - props.edit.entries.length,
  )
  const kept = (entry: number) =>
    plan.value?.kept.flatMap(item =>
      item.entry_id === entry && item.statement_id !== null ? [item.statement_id] : [],
    ) ?? []
  const changedSince = (entry: number) =>
    plan.value?.kept.some(item => item.entry_id === entry && item.statement_id === null) ?? false

  watch(
    open,
    async next => {
      if (!next) return
      plan.value = null
      plan.value = await hikariRequest('/api/v3/wiki/edits/{id}/revert', {
        path: { id: props.edit.id },
        query: props.entry ? { entry_id: props.entry } : {},
      })
    },
    { immediate: true },
  )

  async function confirm() {
    submitting.value = true
    try {
      const result = await hikariRequest('/api/v3/wiki/edits/{id}/revert', {
        method: 'POST',
        path: { id: props.edit.id },
        body: props.entry ? { entry_id: props.entry } : {},
      })
      if ('entries' in result) bus.emit(result.entries)
      toast.success(
        result.kept.length
          ? t('wiki.changes.undoneKept', { count: result.kept.length })
          : t('wiki.history.reverted'),
      )
      emit('done')
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="open" :title="t('wiki.revision.undo')" size="md" :locked="submitting">
    <template #content>
      <Stack v-if="!plan" gap="sm">
        <Skeleton class="h-6 w-1/3" />
        <Skeleton class="h-20" />
      </Stack>
      <Stack v-else gap="lg">
        <Stack v-for="part in parts" :key="part.entry.id" gap="sm">
          <Heading :level="3" size="xs">
            {{
              t('wiki.revision.eyebrow', {
                type: names[part.entry.type]?.label,
                label: part.entry.label || t('common.untitled'),
              })
            }}
          </Heading>
          <Text v-if="changedSince(part.entry.id)" size="sm" tone="danger">
            {{ t('wiki.changes.changedSince') }}
          </Text>
          <Card :padded="false" class="overflow-hidden">
            <WikiDiffTable
              :comparison="part.comparison!"
              :type="part.entry.type"
              :names="names[part.entry.type]?.properties ?? {}"
              :kept="kept(part.entry.id)"
              reverse
            />
          </Card>
        </Stack>
        <Text v-if="rest" size="sm" tone="muted">
          {{ t('wiki.changes.rest', { count: rest }) }}
        </Text>
        <Text v-if="!plan.preview" size="sm" tone="muted">{{ t('wiki.check.nothingToUndo') }}</Text>
        <Text
          v-for="(violation, index) in plan.preview?.violations ?? []"
          :key="index"
          size="sm"
          tone="danger"
        >
          {{ refusalText(violation.reason) }}
        </Text>
      </Stack>
    </template>
    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button
        tone="danger"
        :loading="submitting"
        :disabled="!plan?.preview || plan.preview.violations.length > 0"
        @click="confirm"
      >
        {{ t('common.undo') }}
      </Button>
    </template>
  </Dialog>
</template>

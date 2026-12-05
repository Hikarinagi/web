<script setup lang="ts">
  import {
    Button,
    Center,
    Dialog,
    Empty,
    RadioGroup,
    Spinner,
    Stack,
    Text,
    toast,
  } from '@hina-ui/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import { getLightNovelVolumeLabel, getLightNovelVolumeTitle } from '~/utils/media/light-novel'

  type TermSource = ApiData<'/api/v3/novel-projects/{project_id}/terms/sources', 'get'>[number]

  const props = defineProps<{ projectId: number }>()
  const open = defineModel<boolean>('open', { required: true })
  const emit = defineEmits<{ imported: [] }>()
  const { t } = useLocaleText()

  const sources = ref<TermSource[] | null>(null)
  const picked = ref<number>()
  const importing = ref(false)

  const options = computed(() =>
    (sources.value ?? []).map(source => ({
      value: source.id,
      label: getLightNovelVolumeLabel(source.volume) ?? getLightNovelVolumeTitle(source.volume),
      description: t('workbench.glossary.import.source', {
        owner: displayName(source.owner),
        count: source.term_count,
      }),
    })),
  )
  const selected = computed(() => sources.value?.find(source => source.id === picked.value))
  const preview = computed(() => {
    if (!selected.value) return ''
    const kept = selected.value.term_count - selected.value.new_count
    const added = t('workbench.glossary.import.added', { count: selected.value.new_count })
    return kept ? `${added}${t('workbench.glossary.import.kept', { count: kept })}` : added
  })

  watch(open, async next => {
    if (!next) return
    sources.value = null
    try {
      sources.value = await hikariRequest('/api/v3/novel-projects/{project_id}/terms/sources', {
        path: { project_id: props.projectId },
      })
      picked.value = sources.value[0]?.id
    } catch {
      open.value = false
    }
  })

  async function submit() {
    if (!selected.value || importing.value) return
    importing.value = true
    try {
      await hikariRequest('/api/v3/novel-projects/{project_id}/terms/import', {
        method: 'POST',
        path: { project_id: props.projectId },
        body: { from_project_id: selected.value.id },
      })
      toast.success(t('workbench.glossary.import.done'))
      open.value = false
      emit('imported')
    } finally {
      importing.value = false
    }
  }
</script>

<template>
  <Dialog
    v-model:open="open"
    :title="t('workbench.glossary.import.title')"
    size="sm"
    :locked="importing"
  >
    <template #content>
      <Center v-if="!sources" class="py-8"><Spinner /></Center>
      <Empty v-else-if="!sources.length" size="sm" :title="t('workbench.glossary.import.empty')" />
      <Stack v-else gap="md">
        <RadioGroup
          v-model="picked"
          :options="options"
          :aria-label="t('workbench.glossary.import.sourceProject')"
        />
        <Text v-if="selected" size="sm" tone="muted">{{ preview }}</Text>
      </Stack>
    </template>
    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="importing" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="importing" :disabled="!selected?.new_count" @click="submit">
        {{ t('workbench.importAction') }}
      </Button>
    </template>
  </Dialog>
</template>

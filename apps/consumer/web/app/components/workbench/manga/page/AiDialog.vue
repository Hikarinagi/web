<script setup lang="ts">
  import { Button, Card, Dialog, Stack, Statistic, Text, toast } from '@hina-ui/vue'
  import { useAiCredits } from '~/features/items/ai-credits'
  import { useAiModels } from '~/features/workbench/composables/useAi'
  import type { BackendMangaProject } from '~/features/workbench/manga/manga'

  const props = defineProps<{
    project: BackendMangaProject
    pageIds?: number[]
    pageCount: number
    kind: 'DETECT' | 'OCR' | 'TRANSLATE'
    follow: boolean
  }>()
  const open = defineModel<boolean>('open', { required: true })
  const emit = defineEmits<{ queued: [] }>()

  const { t } = useLocaleText()
  const submitting = ref(false)
  const { credits, load: loadCredits, purchase } = useAiCredits()
  const vision = useAiModels('manga_vision', true)
  const translation = useAiModels('manga_translate')

  const byModel = computed(() => props.kind !== 'TRANSLATE' && props.project.source_lang !== 'ja')
  const translates = computed(() => props.kind === 'TRANSLATE' || props.follow)
  const billed = computed(
    () =>
      (byModel.value && vision.models.value.length > 0) ||
      (translates.value && translation.models.value.length > 0),
  )
  const recognizeCost = computed(() =>
    vision.selected.value ? vision.selected.value.credits_per_page * props.pageCount : 0,
  )
  const title = computed(() =>
    props.follow ? t('workbench.manga.ai.all') : t(`workbench.manga.task.${props.kind}`),
  )

  watch(open, next => {
    if (!next) return
    void loadCredits()
    if (byModel.value) void vision.load()
    if (translates.value) void translation.load()
  })

  async function submit() {
    if (submitting.value) return
    submitting.value = true
    try {
      await hikariRequest('/api/v3/manga-projects/{project_id}/tasks', {
        method: 'post',
        path: { project_id: props.project.id },
        body: {
          kind: props.kind,
          page_ids: props.pageIds,
          follow: props.follow,
          model:
            props.kind === 'TRANSLATE'
              ? (translation.model.value ?? undefined)
              : byModel.value
                ? (vision.model.value ?? undefined)
                : undefined,
          follow_model: props.follow ? (translation.model.value ?? undefined) : undefined,
        },
      })
      toast.success(t('workbench.manga.ai.queued', { title: title.value }))
      open.value = false
      emit('queued')
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog v-model:open="open" :title="title" size="sm" :locked="submitting">
    <template #content>
      <Stack gap="lg">
        <Text size="sm" tone="muted">{{
          t('workbench.manga.ai.pages', { count: pageCount })
        }}</Text>
        <WorkbenchAiModelField
          v-if="byModel && vision.models.value.length"
          v-model="vision.model.value"
          :label="t('workbench.manga.ai.visionModel')"
          :models="vision.models.value"
          unit="page"
        />
        <Statistic
          v-if="byModel && recognizeCost"
          :label="t('workbench.manga.ai.visionCost')"
          :value="recognizeCost"
          :prefix="t('workbench.manga.ai.costPrefix')"
          :suffix="t('workbench.manga.ai.costSuffix')"
        />
        <WorkbenchAiModelField
          v-if="translates && translation.models.value.length"
          v-model="translation.model.value"
          :label="t('workbench.manga.ai.translateModel')"
          :models="translation.models.value"
          unit="kchar"
        />
        <Card v-if="credits && billed" class="bg-subtle">
          <WorkbenchAiWallet :credits="credits" @purchase="purchase()" />
        </Card>
        <Text v-if="billed" size="sm" tone="muted">
          {{ t('workbench.manga.ai.billing') }}
        </Text>
        <Text v-if="follow && translation.models.value.length" size="sm" tone="muted">
          {{ t('workbench.manga.ai.followNote') }}
        </Text>
      </Stack>
    </template>
    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="open = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="submit">{{ t('common.start') }}</Button>
    </template>
  </Dialog>
</template>

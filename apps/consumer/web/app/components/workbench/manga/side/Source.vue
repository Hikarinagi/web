<script setup lang="ts">
  import { Inline, SegmentedControl, Stack, Tag, Text, Textarea } from '@hina-ui/vue'
  import { MANGA_POSITION_OPTIONS } from '~/features/workbench/manga/labels'
  import type { BackendMangaRegion } from '~/features/workbench/manga/manga'

  const props = defineProps<{
    region: BackendMangaRegion
    editable: boolean
    locked: boolean
    labelplus: boolean
  }>()
  const emit = defineEmits<{
    update: [patch: { source_text?: string; position?: 'INSIDE' | 'OUTSIDE' }, id: string]
    focus: []
  }>()

  const { t } = useLocaleText()
  const positionOptions = computed(() =>
    MANGA_POSITION_OPTIONS.map(option => ({ ...option, label: t(option.label) })),
  )
  const positionLabel = useId()
  const draft = ref(props.region.source_text)
  watch(
    () => props.region.source_text,
    text => {
      if (text !== draft.value) draft.value = text
    },
  )
  const commit = () => {
    if (draft.value !== props.region.source_text) {
      emit('update', { source_text: draft.value }, props.region.id)
    }
  }
  const debounced = useDebounceFn(commit, 500)
  watch(draft, () => void debounced())
  onBeforeUnmount(commit)
</script>

<template>
  <Stack gap="sm">
    <Inline v-if="region.machine || locked" gap="xs" align="center">
      <Tag v-if="region.machine" size="sm" tone="warning" variant="outline">
        {{ t('workbench.manga.source.machine') }}
      </Tag>
      <Tag v-if="locked" size="sm" tone="warning" variant="soft">
        {{ t('workbench.manga.regions.locked') }}
      </Tag>
    </Inline>
    <Textarea
      v-model="draft"
      :rows="3"
      autosize
      :readonly="!editable || locked"
      :placeholder="t('workbench.manga.source.placeholder')"
      :aria-label="t('common.originalText')"
      @focus="emit('focus')"
      @blur="commit"
    />
    <Inline v-if="labelplus" gap="sm" align="center" justify="between" :wrap="false">
      <Inline gap="xs" align="center" :wrap="false">
        <Text :id="positionLabel" as="span" size="sm" tone="muted">
          {{ t('workbench.manga.source.position') }}
        </Text>
        <Question
          :show-dialog="false"
          :tooltip="t('workbench.manga.source.positionHint')"
          :aria-label="t('workbench.manga.source.positionHelp')"
        />
      </Inline>
      <SegmentedControl
        :model-value="region.position"
        :options="positionOptions"
        size="sm"
        :disabled="!editable || locked"
        :aria-labelledby="positionLabel"
        @update:model-value="
          value => emit('update', { position: value as 'INSIDE' | 'OUTSIDE' }, region.id)
        "
      />
    </Inline>
  </Stack>
</template>

<script setup lang="ts">
  import { Button, Combobox, Inline, Stack, Text } from '@hina-ui/vue'
  import { useDeskSize } from '~/features/contribute/useDeskSize'
  import type { IntakeVolume } from '~/features/contribute/useNovelIntake'
  import { useVolumeSearch } from '~/features/contribute/useVolumeSearch'
  import { getLightNovelVolumeLabel, getLightNovelVolumeTitle } from '~/utils/media/light-novel'

  const props = defineProps<{ filename: string; suggestion: IntakeVolume | null }>()
  const emit = defineEmits<{ pick: [volume: IntakeVolume] }>()

  const { t } = useLocaleText()
  const { control, field, caption } = useDeskSize()
  const { search, results, loading } = useVolumeSearch()
  const label = (volume: IntakeVolume) =>
    `${volume.series.name_cn || volume.series.name} ${getLightNovelVolumeLabel(volume) ?? getLightNovelVolumeTitle(volume)}`
  const options = computed(() =>
    results.value.map(volume => ({
      value: volume.id,
      label: volume.has_epub ? t('contribute.withListed', { label: label(volume) }) : label(volume),
      disabled: volume.has_epub,
    })),
  )

  function choose(id: string | number | null | undefined) {
    const volume =
      id === 'suggestion' ? props.suggestion : results.value.find(item => item.id === id)
    if (volume && !volume.has_epub) emit('pick', volume)
  }
</script>

<template>
  <Stack gap="xs">
    <Inline v-if="suggestion" align="center" justify="between" gap="sm" :wrap="false">
      <Text :size="caption" tone="muted" class="min-w-0">
        {{ t('contribute.upload.maybe', { label: label(suggestion) })
        }}{{ suggestion.has_epub ? t('contribute.upload.maybeListed') : '' }}
      </Text>
      <Button
        v-if="!suggestion.has_epub"
        :size="control"
        variant="soft"
        tone="neutral"
        class="shrink-0"
        @click="choose('suggestion')"
      >
        {{ t('common.confirmAction') }}
      </Button>
    </Inline>
    <Combobox
      v-model:search="search"
      :model-value="null"
      :options="options"
      :loading="loading"
      :size="field"
      ignore-filter
      :placeholder="t('contribute.searchVolume')"
      :aria-label="t('contribute.upload.target', { name: filename })"
      @update:model-value="choose"
    />
  </Stack>
</template>

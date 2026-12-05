<script setup lang="ts">
  import { Inline, NumberInput, SegmentedControl, Stack, Switch, Text } from '@hina-ui/vue'
  import type { BackendMangaRegion } from '~/features/workbench/manga/manga'
  import type { TypesetStyle } from '~/features/workbench/manga/typeset'

  const props = defineProps<{
    region: BackendMangaRegion
    style: TypesetStyle
    editable: boolean
  }>()
  const emit = defineEmits<{ update: [style: Record<string, unknown>] }>()

  const { t } = useLocaleText()
  const DIRECTION_OPTIONS = computed(() => [
    { value: 'vertical', label: t('workbench.manga.style.vertical') },
    { value: 'horizontal', label: t('workbench.manga.style.horizontal') },
  ])
  const FONT_OPTIONS = computed(() => [
    { value: 'sans', label: t('workbench.manga.style.sans') },
    { value: 'serif', label: t('workbench.manga.style.serif') },
  ])
  const COLOR_OPTIONS = computed(() => [
    { value: 'black', label: t('workbench.manga.style.black') },
    { value: 'white', label: t('workbench.manga.style.white') },
  ])

  function set(patch: Partial<TypesetStyle>) {
    emit('update', { ...(props.region.style ?? {}), ...props.style, ...patch })
  }
</script>

<template>
  <Stack gap="sm">
    <Inline gap="sm" align="center">
      <SegmentedControl
        :model-value="style.vertical ? 'vertical' : 'horizontal'"
        :options="DIRECTION_OPTIONS"
        size="sm"
        :disabled="!editable"
        :aria-label="t('workbench.manga.style.direction')"
        @update:model-value="value => set({ vertical: value === 'vertical' })"
      />
      <SegmentedControl
        :model-value="style.font"
        :options="FONT_OPTIONS"
        size="sm"
        :disabled="!editable"
        :aria-label="t('common.font')"
        @update:model-value="value => set({ font: value as 'sans' | 'serif' })"
      />
      <SegmentedControl
        :model-value="style.color"
        :options="COLOR_OPTIONS"
        size="sm"
        :disabled="!editable"
        :aria-label="t('common.textColor')"
        @update:model-value="value => set({ color: value as 'black' | 'white' })"
      />
    </Inline>
    <Inline gap="sm" align="center">
      <Text size="sm" tone="muted">{{ t('common.fontSize') }}</Text>
      <NumberInput
        :model-value="style.size"
        :min="6"
        :max="400"
        size="sm"
        :placeholder="t('common.auto')"
        :disabled="!editable"
        :aria-label="t('common.fontSize')"
        class="w-28"
        @update:model-value="value => set({ size: typeof value === 'number' ? value : null })"
      />
      <Switch
        :model-value="style.stroke"
        :disabled="!editable"
        @update:model-value="value => set({ stroke: !!value })"
      >
        {{ t('workbench.manga.style.stroke') }}
      </Switch>
      <Switch
        :model-value="style.fill"
        :disabled="!editable"
        @update:model-value="value => set({ fill: !!value })"
      >
        {{ t('workbench.manga.style.fill') }}
      </Switch>
    </Inline>
  </Stack>
</template>

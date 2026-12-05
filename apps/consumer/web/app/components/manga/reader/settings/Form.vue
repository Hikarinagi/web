<script setup lang="ts">
  import { Button, FormField, SegmentedControl, Stack, Switch } from '@hina-ui/vue'
  import {
    MANGA_READER_BACKGROUND_OPTIONS,
    MANGA_READER_DIRECTION_OPTIONS,
    MANGA_READER_FIT_OPTIONS,
    MANGA_READER_LAYOUT_OPTIONS,
    MANGA_READER_MODE_OPTIONS,
    type MangaReaderBackground,
    type MangaReaderDirection,
    type MangaReaderFit,
    type MangaReaderLayout,
    type MangaReaderMode,
    type MangaReaderSettings,
  } from '../lib/settings'

  defineOptions({ name: 'MangaReaderSettingsForm' })

  defineProps<{ narrow: boolean }>()
  const settings = defineModel<MangaReaderSettings>('settings', { required: true })
  const mode = defineModel<MangaReaderMode>('mode', { required: true })
  const direction = defineModel<MangaReaderDirection>('direction', { required: true })
  const emit = defineEmits<{ guide: [] }>()
  const { t } = useLocaleText()

  function update(patch: Partial<MangaReaderSettings>) {
    settings.value = { ...settings.value, ...patch }
  }
</script>

<template>
  <Stack gap="md">
    <FormField :label="t('common.reader.mode')">
      <SegmentedControl
        :model-value="mode"
        :options="MANGA_READER_MODE_OPTIONS.map(option => ({ ...option, label: t(option.label) }))"
        size="sm"
        block
        @update:model-value="value => (mode = value as MangaReaderMode)"
      />
    </FormField>
    <FormField v-if="mode === 'paged'" :label="t('manga.reader.settings.direction')">
      <SegmentedControl
        :model-value="direction"
        :options="
          MANGA_READER_DIRECTION_OPTIONS.map(option => ({ ...option, label: t(option.label) }))
        "
        size="sm"
        block
        @update:model-value="value => (direction = value as MangaReaderDirection)"
      />
    </FormField>
    <template v-if="!narrow && mode === 'paged'">
      <FormField :label="t('manga.reader.settings.layout')">
        <SegmentedControl
          :model-value="settings.layout"
          :options="
            MANGA_READER_LAYOUT_OPTIONS.map(option => ({ ...option, label: t(option.label) }))
          "
          size="sm"
          block
          @update:model-value="value => update({ layout: value as MangaReaderLayout })"
        />
      </FormField>
      <Switch
        :model-value="settings.cover_alone"
        size="sm"
        control-placement="end"
        block
        @update:model-value="value => update({ cover_alone: value })"
      >
        {{ t('manga.reader.settings.coverAlone') }}
      </Switch>
      <FormField :label="t('manga.reader.settings.fit')">
        <SegmentedControl
          :model-value="settings.fit"
          :options="MANGA_READER_FIT_OPTIONS.map(option => ({ ...option, label: t(option.label) }))"
          size="sm"
          block
          @update:model-value="value => update({ fit: value as MangaReaderFit })"
        />
      </FormField>
    </template>
    <FormField :label="t('manga.reader.settings.background')">
      <SegmentedControl
        :model-value="settings.background"
        :options="
          MANGA_READER_BACKGROUND_OPTIONS.map(option => ({ ...option, label: t(option.label) }))
        "
        size="sm"
        block
        @update:model-value="value => update({ background: value as MangaReaderBackground })"
      />
    </FormField>
    <Stack gap="sm">
      <Switch
        v-if="mode === 'paged'"
        :model-value="settings.tap_sides"
        size="sm"
        control-placement="end"
        block
        @update:model-value="value => update({ tap_sides: value })"
      >
        {{ t('common.reader.tapTurn') }}
      </Switch>
      <Switch
        :model-value="settings.show_page_number"
        size="sm"
        control-placement="end"
        block
        @update:model-value="value => update({ show_page_number: value })"
      >
        {{ t('manga.reader.settings.showPageNumber') }}
      </Switch>
      <Switch
        v-if="mode === 'paged'"
        :model-value="settings.page_animation"
        size="sm"
        control-placement="end"
        block
        @update:model-value="value => update({ page_animation: value })"
      >
        {{ t('manga.reader.settings.animation') }}
      </Switch>
    </Stack>
    <Button data-tour="guide" variant="link" size="sm" class="self-start" @click="emit('guide')">
      {{ t('manga.reader.settings.guide') }}
    </Button>
  </Stack>
</template>

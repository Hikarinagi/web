<script setup lang="ts">
  import { Divider, SegmentedControl, Stack, Switch, Text } from '@hina-ui/vue'
  import { useReader } from '~/features/light-novel-reader/context'
  import {
    deviceDefaults,
    READER_EFFECTS,
    READER_FLOWS,
    READER_RANGES,
    READER_SPREADS,
    type ReaderEffect,
    type ReaderFlow,
    type ReaderSpread,
    widestPage,
  } from '~/features/light-novel-reader/settings'

  defineOptions({ name: 'LightNovelReaderSettingsPanel' })

  const { settings } = useReader()
  const { device, phone } = settings
  const wakeLock = useWakeLock()
  const { width: windowWidth } = useWindowSize()
  const pageMax = computed(() => widestPage(windowWidth.value))
  const { t } = useLocaleText()

  const flow = computed({
    get: () => device.value.flow,
    set: value => settings.update('flow', value as ReaderFlow),
  })
  const paged = computed(() => device.value.flow === 'paged')
  const spread = computed({
    get: () => device.value.spread,
    set: value => settings.update('spread', value as ReaderSpread),
  })
  const effect = computed({
    get: () => device.value.effect,
    set: value => settings.update('effect', value as ReaderEffect),
  })
</script>

<template>
  <Stack gap="lg">
    <Stack gap="sm" data-tour="settings-theme">
      <Text size="sm" tone="muted">{{ t('lightNovelReader.settings.theme') }}</Text>
      <LightNovelReaderSettingsThemes />
    </Stack>
    <Stack gap="sm">
      <Text size="sm" tone="muted">{{ t('common.font') }}</Text>
      <LightNovelReaderSettingsFonts />
    </Stack>
    <LightNovelReaderSettingsRange
      data-tour="settings-size"
      :label="t('common.fontSize')"
      :value="device.fontSize"
      v-bind="READER_RANGES.fontSize"
      @change="settings.update('fontSize', $event)"
    />
    <LightNovelReaderSettingsRange
      :label="t('lightNovelReader.settings.lineHeight')"
      :value="device.lineHeight"
      v-bind="READER_RANGES.lineHeight"
      :digits="1"
      @change="settings.update('lineHeight', $event)"
    />
    <LightNovelReaderSettingsRange
      :label="t('lightNovelReader.settings.margin')"
      :value="device.margin"
      v-bind="READER_RANGES.margin"
      @change="settings.update('margin', $event)"
    />
    <Stack gap="sm">
      <Text size="sm" tone="muted">{{ t('common.reader.mode') }}</Text>
      <SegmentedControl
        v-model="flow"
        :options="READER_FLOWS.map(option => ({ ...option, label: t(option.label) }))"
        block
        :aria-label="t('common.reader.mode')"
      />
    </Stack>
    <LightNovelReaderSettingsRange
      v-if="!paged && windowWidth > READER_RANGES.pageWidth.min"
      :label="t('lightNovelReader.settings.pageWidth')"
      :value="Math.min(device.pageWidth, pageMax)"
      :min="READER_RANGES.pageWidth.min"
      :max="pageMax"
      :step="READER_RANGES.pageWidth.step"
      :default-value="deviceDefaults(phone).pageWidth"
      @change="settings.update('pageWidth', $event)"
    />
    <Stack v-if="!phone && paged" gap="sm">
      <Text size="sm" tone="muted">{{ t('lightNovelReader.settings.spread') }}</Text>
      <SegmentedControl
        v-model="spread"
        :options="READER_SPREADS.map(option => ({ ...option, label: t(option.label) }))"
        block
        :aria-label="t('lightNovelReader.settings.spread')"
      />
    </Stack>
    <Stack v-if="paged" gap="sm">
      <Text size="sm" tone="muted">{{ t('lightNovelReader.settings.effect') }}</Text>
      <SegmentedControl
        v-model="effect"
        :options="READER_EFFECTS.map(option => ({ ...option, label: t(option.label) }))"
        block
        :aria-label="t('lightNovelReader.settings.effect')"
      />
    </Stack>
    <Divider />
    <Stack gap="md">
      <Switch
        v-if="paged"
        data-tour="settings-tap"
        :model-value="device.tapTurn"
        @update:model-value="settings.update('tapTurn', Boolean($event))"
      >
        {{ t('common.reader.tapTurn') }}
      </Switch>
      <Switch
        v-if="!phone"
        :model-value="device.showTime"
        @update:model-value="settings.update('showTime', Boolean($event))"
      >
        {{ t('lightNovelReader.settings.showTime') }}
      </Switch>
      <Switch
        v-else
        :model-value="wakeLock.isSupported.value && device.keepAwake"
        :disabled="!wakeLock.isSupported.value"
        :description="
          wakeLock.isSupported.value ? undefined : t('lightNovelReader.settings.unsupported')
        "
        @update:model-value="settings.update('keepAwake', Boolean($event))"
      >
        {{ t('lightNovelReader.settings.keepAwake') }}
      </Switch>
      <Switch
        :model-value="device.showGuide"
        @update:model-value="settings.update('showGuide', Boolean($event))"
      >
        {{ t('lightNovelReader.settings.showGuide') }}
      </Switch>
    </Stack>
  </Stack>
</template>

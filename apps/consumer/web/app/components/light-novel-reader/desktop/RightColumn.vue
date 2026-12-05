<script setup lang="ts">
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderDesktopRightColumn' })

  const { shell } = useReader()
  const { rightDocked } = shell
  const { t } = useLocaleText()
</script>

<template>
  <LightNovelReaderDesktopColumn
    side="right"
    :label="t('common.reader.settings')"
    :open="rightDocked !== null"
  >
    <LightNovelReaderPanel
      :title="t('common.reader.settings')"
      @close="shell.togglePanel('settings')"
    >
      <LightNovelReaderSettingsPanel />
      <template #footer><LightNovelReaderSettingsFooter /></template>
    </LightNovelReaderPanel>
  </LightNovelReaderDesktopColumn>
</template>

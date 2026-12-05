<script setup lang="ts">
  import { Drawer } from '@hina-ui/vue'
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderDesktopDrawers' })

  const { shell } = useReader()
  const { dockLeft, dockRight, drawer } = shell
  const { t } = useLocaleText()

  const toc = computed({
    get: () => !dockLeft.value && drawer.value === 'left',
    set: open => (drawer.value = open ? 'left' : null),
  })
  const settings = computed({
    get: () => !dockRight.value && drawer.value === 'settings',
    set: open => (drawer.value = open ? 'settings' : null),
  })
</script>

<template>
  <Drawer v-model:open="toc" :title="t('lightNovelReader.navigation.label')" side="start" size="sm">
    <template #body="{ close }">
      <LightNovelReaderNavigationPanel standalone @close="close" />
    </template>
  </Drawer>
  <Drawer v-model:open="settings" :title="t('common.reader.settings')" side="end" size="md">
    <template #body="{ close }">
      <LightNovelReaderPanel :title="t('common.reader.settings')" @close="close">
        <LightNovelReaderSettingsPanel />
        <template #footer><LightNovelReaderSettingsFooter /></template>
      </LightNovelReaderPanel>
    </template>
  </Drawer>
</template>

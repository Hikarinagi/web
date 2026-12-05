<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, IconButton, Kbd } from '@hina-ui/vue'
  import { Ellipsis, Flag, Keyboard } from '@lucide/vue'
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderMore' })

  const { shell } = useReader()
  const { phone, shortcuts, report } = shell
  const { t } = useLocaleText()
</script>

<template>
  <DropdownMenu :label="t('common.more')" align="end">
    <IconButton :label="t('common.more')" variant="ghost">
      <Ellipsis aria-hidden="true" />
    </IconButton>
    <template #content>
      <DropdownMenuItem v-if="!phone" @select="shortcuts = true">
        <template #icon><Keyboard /></template>
        {{ t('common.shortcuts') }}
        <template #trailing><Kbd>?</Kbd></template>
      </DropdownMenuItem>
      <DropdownMenuItem @select="report = true">
        <template #icon><Flag /></template>
        {{ t('lightNovelReader.report.title') }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

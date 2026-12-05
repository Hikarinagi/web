<script setup lang="ts">
  import { Empty } from '@hina-ui/vue'
  import { Clock } from '@lucide/vue'

  defineOptions({ name: 'HikariEditorPluginsEmojiPickerRecentEmpty' })

  const { t } = useLocaleText()
</script>

<template>
  <Empty size="sm" :title="t('hikariEditor.emoji.recentEmpty')" class="px-3 py-6">
    <template #icon><Clock /></template>
  </Empty>
</template>

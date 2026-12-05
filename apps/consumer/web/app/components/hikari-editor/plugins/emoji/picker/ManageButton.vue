<script setup lang="ts">
  import { Settings2 } from '@lucide/vue'

  defineOptions({ name: 'HikariEditorPluginsEmojiPickerManageButton' })

  const store = useEmojiManageStore()
  const { t } = useLocaleText()
</script>

<template>
  <IconButton
    login-required
    :label="t('hikariEditor.emoji.manage')"
    side="bottom"
    class="shrink-0"
    @click="store.show()"
  >
    <Settings2 />
  </IconButton>
</template>

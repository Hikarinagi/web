<script setup lang="ts">
  import { Dialog } from '@hina-ui/vue'

  defineOptions({ name: 'ChangelogDialog' })

  const visible = defineModel<boolean>('visible', { default: false })
  const { t } = useLocaleText()
</script>

<template>
  <Dialog v-model:open="visible" :title="t('changelog.title')" size="lg">
    <template #content>
      <ChangelogList />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
  import { Download } from '@lucide/vue'

  defineProps<{ loading: boolean }>()
  defineEmits<{ click: [] }>()

  const { t } = useLocaleText()
</script>

<template>
  <IconButton
    login-required
    :label="t('download.dialog.title')"
    side="bottom"
    size="lg"
    :loading="loading"
    @click="$emit('click')"
  >
    <Download aria-hidden="true" />
  </IconButton>
</template>

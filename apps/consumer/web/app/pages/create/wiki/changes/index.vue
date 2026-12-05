<script setup lang="ts">
  import { Empty } from '@hina-ui/vue'

  const { t } = useLocaleText()
</script>

<template>
  <Empty :title="t('create.changes.pick')" class="py-24" />
</template>

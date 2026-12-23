<script setup lang="ts">
  import { Center, Tag } from '@hina-ui/vue'

  defineOptions({ name: 'EntryMachineTag' })

  const { t } = useLocaleText()
</script>

<template>
  <Center inline as="span" data-nosnippet class="me-2 h-lh align-top"
    ><Tag>{{ t('common.machineTranslation') }}</Tag></Center
  >
</template>

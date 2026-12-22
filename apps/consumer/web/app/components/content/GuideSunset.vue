<script setup lang="ts">
  import { Text } from '@hina-ui/vue'
  import { OPEN_API_V3 } from '@hikarinagi/shared'

  defineOptions({ name: 'GuideSunset' })
</script>

<template>
  <Text as="strong" size="inherit" tone="inherit" weight="semibold">
    {{ formatDatePart(OPEN_API_V3.sunset, 'date') }}
  </Text>
</template>

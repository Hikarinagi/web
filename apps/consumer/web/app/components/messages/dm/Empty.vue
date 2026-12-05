<script setup lang="ts">
  import { Center, Empty } from '@hina-ui/vue'
  import { MessagesSquare } from '@lucide/vue'

  defineOptions({ name: 'MessagesDmEmpty' })

  const { t } = useLocaleText()
</script>

<template>
  <Center class="h-full px-6">
    <Empty :title="t('messages.dm.empty')">
      <template #icon><MessagesSquare /></template>
    </Empty>
  </Center>
</template>

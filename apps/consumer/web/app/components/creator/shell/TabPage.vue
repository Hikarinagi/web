<script setup lang="ts">
  defineOptions({ name: 'CreatorShellTabPage' })

  const tabs = useCreatorTabsStore()
  const path = useRoute().path
  const born = tabs.closeCount(path)
  const open = computed(() => tabs.closeCount(path) === born)
</script>

<template>
  <slot v-if="open" />
</template>

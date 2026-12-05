<script setup lang="ts">
  defineOptions({ name: 'PageMeItems' })
  definePageMeta({ title: 'layout.userMenu.items' })

  const { data, refresh } = await useHikariApiData('/api/pages/me/items', { fatal: true })
</script>

<template>
  <MeItemPanel v-if="data" :data="data" :refresh="refresh" />
</template>

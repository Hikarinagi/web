<script setup lang="ts">
  defineOptions({ name: 'DevelopersConsolePage' })

  const { data, refresh } = await useHikariApiData('/api/pages/developers/console', {
    fatal: true,
  })

  const { t } = useLocaleText()

  useHikariSeoMeta({ title: t('developers.console.title') })
</script>

<template>
  <DeveloperConsoleApps v-if="data" :apps="data.apps" :limit="data.limit" @changed="refresh" />
</template>

<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'

  defineOptions({ name: 'DevelopersConsolePage' })

  const { data, refresh } = await useHikariApiData('/api/pages/developers/console', {
    fatal: true,
  })

  const { t } = useLocaleText()

  useHikariSeoMeta({ title: t('developers.console.title') })
</script>

<template>
  <Stack v-if="data" gap="lg">
    <DeveloperReferenceDeprecation v-if="data.apps.length" />
    <DeveloperConsoleApps :apps="data.apps" :limit="data.limit" @changed="refresh" />
  </Stack>
</template>

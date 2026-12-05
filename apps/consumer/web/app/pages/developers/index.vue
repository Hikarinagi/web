<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'

  defineOptions({ name: 'DevelopersPage' })
  definePageMeta({ container: 'full' })

  const { t } = useLocaleText()

  useHikariSeoMeta({
    title: t('common.section.developers'),
    description: () => t('developers.landing.description'),
  })
</script>

<template>
  <Stack gap="none" class="-mt-(--app-header-height)">
    <DeveloperLandingHero />

    <Stack gap="none" class="px-6 py-14">
      <Stack gap="none" class="mx-auto w-full max-w-app">
        <DeveloperLandingFlow />
      </Stack>
    </Stack>
  </Stack>
</template>

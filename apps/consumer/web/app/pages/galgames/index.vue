<script setup lang="ts">
  import type { GalgamesPageData } from '~~/server/api/pages/galgames.get'

  defineOptions({ name: 'GalgamesPage' })
  definePageMeta({ container: 'full', footer: false })

  const auth = useAuthStore()
  const { data, refresh } = await useHikariApiData<GalgamesPageData>('/api/pages/galgames', {
    fatal: true,
  })
  watch(
    () => auth.isAuthenticated,
    () => refresh(),
  )

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('galgames.index.title'),
    description: () => t('galgames.index.description'),
  })
</script>

<template>
  <LandingGalgamePage v-if="data" :data="data" />
</template>

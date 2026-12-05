<script setup lang="ts">
  import type { MangasPageData } from '~~/server/api/pages/mangas.get'

  defineOptions({ name: 'MangasPage' })
  definePageMeta({ container: 'full', footer: false })

  const auth = useAuthStore()
  const { data, refresh } = await useHikariApiData<MangasPageData>('/api/pages/mangas', {
    fatal: true,
  })
  watch(
    () => auth.isAuthenticated,
    () => refresh(),
  )

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('layout.nav.manga'),
    description: () => t('mangas.index.description'),
  })
</script>

<template>
  <LandingMangaPage v-if="data" :data="data" />
</template>

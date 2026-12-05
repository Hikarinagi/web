<script setup lang="ts">
  import type { LightNovelsPageData } from '~~/server/api/pages/light-novels.get'

  defineOptions({ name: 'LightNovelsPage' })
  definePageMeta({ container: 'full', footer: false })

  const auth = useAuthStore()
  const { data, refresh } = await useHikariApiData<LightNovelsPageData>('/api/pages/light-novels', {
    fatal: true,
  })
  watch(
    () => auth.isAuthenticated,
    () => refresh(),
  )

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: t('lightNovels.index.title'),
    description: () => t('lightNovels.index.description'),
  })
</script>

<template>
  <LandingLightNovelPage v-if="data" :data="data" />
</template>

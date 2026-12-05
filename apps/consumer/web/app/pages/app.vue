<script setup lang="ts">
  import type { AppPageData } from '~~/server/api/pages/app.get'

  defineOptions({ name: 'AppPage' })

  definePageMeta({ container: 'full' })

  const { data } = await useHikariApiData<AppPageData>('/api/pages/app', { fatal: true })
  const { t } = useLocaleText()

  useHikariSeoMeta({
    title: t('common.downloadApp'),
    description: () => t('app.page.description'),
  })
</script>

<template>
  <AppHero
    v-if="data"
    class="-mt-(--app-header-height)"
    :release="data.release"
    :android-url="data.android_url"
  />
</template>

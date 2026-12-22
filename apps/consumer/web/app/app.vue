<script setup lang="ts">
  import { TooltipProvider } from '@hina-ui/vue'
  import { MotionConfig } from 'motion-v'
  import type { RouteLocationNormalizedLoaded } from 'vue-router'
  import HikariProvider from './provider.vue'
  import { SITE_CONFIG } from '~/config/site'
  import { TRANSITION } from '~/lib/motion'

  useLocaleRoot()
  const { t } = useLocaleText()

  useHikariSeoMeta({
    title: () => t('layout.site.title'),
    description: () => t('layout.site.description'),
    appendSiteName: false,
  })

  const route = useRoute()
  const auth = useAuthStore()
  const tabs = useCreatorTabsStore()
  const creator = computed(() => route.meta.layout === 'creator')
  const bare = computed(() => route.meta.layout === false)
  const keepalive = computed(() =>
    creator.value
      ? { max: 12 }
      : { include: ['HomePage', 'GalgamesPage', 'LightNovelsPage', 'MangasPage'] },
  )
  const creatorKey = (page: RouteLocationNormalizedLoaded) =>
    `${tabs.pageKey(page.path)}:${String(page.matched[0]?.name ?? '')}`

  useSchemaOrg([
    defineWebSite({
      name: SITE_CONFIG.name,
      potentialAction: [defineSearchAction({ target: '/search?q={search_term_string}' })],
    }),
  ])
</script>

<template>
  <MotionConfig :transition="TRANSITION" reduced-motion="user">
    <TooltipProvider>
      <HikariProvider v-if="!bare" />
      <NuxtErrorBoundary>
        <ErrorRecoverableGuard>
          <NuxtLayout>
            <NuxtPage
              v-slot="{ Component, route: page }"
              :keepalive="keepalive"
              :page-key="creator ? creatorKey : undefined"
            >
              <CreatorShellTabPage v-if="page.meta.layout === 'creator'">
                <component :is="Component" />
              </CreatorShellTabPage>
              <component :is="Component" v-else />
            </NuxtPage>
          </NuxtLayout>
        </ErrorRecoverableGuard>
        <template #error="{ error, clearError: reset }">
          <ErrorPage :error="error" :reset="reset" :show-header="false" />
        </template>
      </NuxtErrorBoundary>
      <template v-if="!bare">
        <MediaLibrary />
        <ClientOnly>
          <LazyMascotWidget v-if="!auth.banned" />
        </ClientOnly>
      </template>
    </TooltipProvider>
  </MotionConfig>
</template>

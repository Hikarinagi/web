<script setup lang="ts">
  import type { SearchPageData } from '~~/server/api/pages/search.get'
  import { readSearchQuery, searchBff } from '~/features/search/results'

  defineOptions({ name: 'SearchPage' })
  definePageMeta({ container: 'full', scrollToTop: true })

  const route = useRoute()
  const { data } = await useHikariApiData<SearchPageData>(searchBff(readSearchQuery(route.query)), {
    fatal: true,
    watch: false,
  })

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: () => {
      const q = readSearchQuery(route.query).q
      return q ? [t('search.resultsOf', { q }), t('layout.search.label')] : t('layout.search.label')
    },
    description: () => t('search.description'),
  })
</script>

<template>
  <SearchResultsShell v-if="data" :initial="data" />
</template>

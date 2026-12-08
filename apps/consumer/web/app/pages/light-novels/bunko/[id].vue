<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { CATALOG_PAGE_SIZE, type CatalogSort } from '~/features/light-novel/catalog'

  defineOptions({ name: 'LightNovelBunkoPage' })
  definePageMeta({ container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData(`/api/pages/light-novels/bunko/${id}`, { fatal: true })
  await redirectIfMerged(data)

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: () =>
      data.value
        ? t('lightNovels.bunko.title', { name: data.value.masthead.name })
        : t('common.facts.label'),
    description: () =>
      data.value
        ? t('lightNovels.bunko.description', {
            name: data.value.masthead.name,
            count: data.value.works.meta.total_items,
          })
        : undefined,
  })

  function load(page: number, sort: CatalogSort) {
    return hikariRequest('/api/v3/producers/{id}/light-novels', {
      path: { id },
      query: { relation: 'bunko', sort, page, page_size: CATALOG_PAGE_SIZE },
    })
  }
</script>

<template>
  <Stack v-if="data" gap="none" class="-mt-(--app-header-height)">
    <LightNovelCatalogMasthead :masthead="data.masthead" :total="data.works.meta.total_items" />
    <LightNovelCatalog :initial="data.works" :total="data.works.meta.total_items" :load="load" />
  </Stack>
</template>

<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { CATALOG_PAGE_SIZE, type CatalogSort } from '~/features/manga/catalog'

  defineOptions({ name: 'MangaMagazinePage' })
  definePageMeta({ container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData(`/api/pages/mangas/magazine/${id}`, { fatal: true })
  await redirectIfMerged(data)

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: () =>
      data.value
        ? t('mangas.magazine.title', { name: data.value.masthead.name })
        : t('mangas.magazine.eyebrow'),
    description: () =>
      data.value
        ? t('mangas.magazine.description', {
            name: data.value.masthead.name,
            count: data.value.works.meta.total_items,
          })
        : undefined,
  })

  function load(page: number, sort: CatalogSort) {
    return hikariRequest('/api/v3/producers/{id}/mangas', {
      path: { id },
      query: { role: 'MAGAZINE', sort, page, page_size: CATALOG_PAGE_SIZE },
    })
  }
</script>

<template>
  <Stack v-if="data" gap="none" class="-mt-(--app-header-height)">
    <MangaCatalogMasthead :masthead="data.masthead" :total="data.works.meta.total_items" />
    <MangaCatalog :initial="data.works" :total="data.works.meta.total_items" :load="load" />
  </Stack>
</template>

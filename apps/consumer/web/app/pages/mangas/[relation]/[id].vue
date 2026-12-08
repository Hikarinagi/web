<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import {
    CATALOG_PAGE_SIZE,
    MANGA_STAFF_CATALOGS,
    type CatalogSort,
    type MangaStaffCatalogSlug,
  } from '~/features/manga/catalog'

  defineOptions({ name: 'MangaStaffCatalogPage' })
  definePageMeta({ container: 'full' })

  const { t } = useLocaleText()
  const route = useRoute()
  const relation = String(route.params.relation) as MangaStaffCatalogSlug
  const catalog = MANGA_STAFF_CATALOGS[relation]
  if (!catalog) {
    throw createError({ statusCode: 404, message: t('mangas.relation.notFound') })
  }
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData(`/api/pages/mangas/staff/${relation}/${id}`, {
    fatal: true,
  })
  await redirectIfMerged(data)

  useHikariSeoMeta({
    title: () =>
      data.value
        ? t('mangas.relation.title', { name: data.value.masthead.name })
        : t(catalog.eyebrow),
    description: () =>
      data.value
        ? t('mangas.relation.description', {
            name: data.value.masthead.name,
            role: t(catalog.eyebrow),
            count: data.value.works.meta.total_items,
          })
        : undefined,
  })

  function load(page: number, sort: CatalogSort) {
    return hikariRequest('/api/v3/people/{id}/mangas', {
      path: { id },
      query: { role: catalog.role, sort, page, page_size: CATALOG_PAGE_SIZE },
    })
  }
</script>

<template>
  <Stack v-if="data" gap="none" class="-mt-(--app-header-height)">
    <MangaCatalogMasthead :masthead="data.masthead" :total="data.works.meta.total_items" />
    <MangaCatalog :initial="data.works" :total="data.works.meta.total_items" :load="load" />
  </Stack>
</template>

<script setup lang="ts">
  import { Card, Divider, Empty } from '@hina-ui/vue'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'

  defineOptions({ name: 'GalgameProducts' })
  defineProps<{ products: GalgamePageData['products']; dlsite: GalgamePageData['dlsite'] }>()

  const route = useRoute()
  const router = useRouter()
  const select = (id: number) => router.replace({ query: { ...route.query, product: String(id) } })
  const { t } = useLocaleText()
</script>

<template>
  <EntrySectionHead id="releases" :title="t('galgame.section.releases')" :count="products.length" />
  <Card v-if="products.length" :padded="false">
    <template v-for="(product, index) in products" :key="product.id">
      <Divider v-if="index > 0" />
      <GalgameProductsRow :product="product" @select="select(product.id)" />
    </template>
  </Card>
  <Card v-else><Empty :title="t('galgame.section.noReleases')" size="sm" /></Card>
  <GalgameProductsDrawer :dlsite="dlsite" />
</template>

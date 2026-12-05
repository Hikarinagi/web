<script setup lang="ts">
  import type { ProducerPageData } from '~~/server/api/pages/producers/[id].get'
  import { orgBff, readOrgQuery } from '~/features/org/results'
  import { producerSeo } from '~/features/seo/producer'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData<ProducerPageData>(orgBff(id, readOrgQuery(route.query)), {
    fatal: true,
    watch: false,
  })
  await redirectIfMerged(data)

  const { t } = useLocaleText()
  const seo = computed(() => (data.value ? producerSeo(data.value, t) : null))

  useHikariSeoMeta({
    title: () => seo.value?.title ?? t('common.kind.producer'),
    headerTitle: () => seo.value?.headerTitle ?? t('common.kind.producer'),
    description: () => seo.value?.description,
    card: { type: 'producer', id },
    type: 'profile',
    schemaOrg: seo.value?.schema,
  })
</script>

<template>
  <OrgPage v-if="data" :data="data" class="-mt-(--app-header-height)" />
</template>

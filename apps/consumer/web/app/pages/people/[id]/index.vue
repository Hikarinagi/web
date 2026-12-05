<script setup lang="ts">
  import type { PeoplePageData } from '~~/server/api/pages/people/[id].get'
  import { personBff, readPersonQuery } from '~/features/person/results'
  import { personSeo } from '~/features/seo/person'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData<PeoplePageData>(
    personBff(id, readPersonQuery(route.query)),
    { fatal: true, watch: false },
  )
  await redirectIfMerged(data)

  const { t } = useLocaleText()
  const seo = computed(() => (data.value ? personSeo(data.value, t) : null))

  useHikariSeoMeta({
    title: () => seo.value?.title ?? t('common.kind.person'),
    headerTitle: () => seo.value?.headerTitle ?? t('common.kind.person'),
    description: () => seo.value?.description,
    card: { type: 'person', id },
    type: 'profile',
    schemaOrg: seo.value?.schema,
  })
</script>

<template>
  <PersonPage v-if="data" :data="data" class="-mt-(--app-header-height)" />
</template>

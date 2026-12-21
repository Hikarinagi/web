<script setup lang="ts">
  import type { CharacterPageData } from '~~/server/api/pages/characters/[id].get'
  import { readSpoiler, readWork } from '~/features/character/appearances'
  import { characterSeo } from '~/features/seo/character'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData<CharacterPageData>(
    () => {
      const work = readWork(route.query)
      const spoiler = readSpoiler(route.query)
      const query = new URLSearchParams({
        ...(work ? { work } : {}),
        ...(spoiler ? { spoiler } : {}),
      }).toString()
      return `/api/pages/characters/${id}${query ? `?${query}` : ''}`
    },
    { fatal: true },
  )
  await redirectIfMerged(data)
  if (import.meta.server && data.value?.redundant_work) {
    const spoiler = readSpoiler(route.query)
    await navigateTo(spoiler ? `/characters/${id}?spoiler=${spoiler}` : `/characters/${id}`, {
      redirectCode: 301,
    })
  }

  const { t } = useLocaleText()
  const seo = computed(() => (data.value ? characterSeo(data.value, t) : null))

  useHikariSeoMeta({
    title: () => seo.value?.title ?? t('common.kind.character'),
    headerTitle: () => seo.value?.headerTitle ?? t('common.kind.character'),
    description: () => seo.value?.description,
    card: { type: 'character', id },
    type: 'profile',
    schemaOrg: seo.value?.schema,
  })
</script>

<template>
  <CharacterPage v-if="data" :data="data" class="-mt-(--app-header-height)" />
</template>

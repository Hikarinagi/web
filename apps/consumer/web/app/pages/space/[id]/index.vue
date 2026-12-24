<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { SpacePageData } from '~~/server/api/pages/space/[id].get'
  import { readSpaceRouteQuery, spacePageBffPath } from '~/features/space/route'

  definePageMeta({ container: 'full', footer: false })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)
  const pageRequest = spacePageBffPath(id, readSpaceRouteQuery(route.query))

  const { data } = await useHikariApiData<SpacePageData>(pageRequest, { fatal: true })
  const { t } = useLocaleText()

  useHikariSeoMeta({
    title: () => [
      t('space.page.title', { name: displayName(data.value?.profile, t('common.anonymous')) }),
      t('common.personalSpace'),
    ],
    description: () => [data.value?.profile.signature, data.value?.profile.bio],
    card: { type: 'user', id },
    type: 'profile',
  })
</script>

<template>
  <Stack v-if="data" gap="none" class="-mt-(--app-header-height)">
    <SpaceHero :profile="data.profile" :statistics="data.statistics" :is-self="data.is_self" />
    <SpaceTabSection :user-id="id" :initial="data" />
  </Stack>
</template>

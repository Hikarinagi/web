<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { galgameDownloadSeo } from '~/features/seo/galgame-download'

  definePageMeta({ container: 'full' })

  const route = useRoute()
  const galgameId = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)

  const { data } = await useHikariApiData(`/api/pages/galgames/${galgameId}/downloads`, {
    fatal: true,
  })
  await redirectIfMerged(data)
  useNsfwDetailGate(() => data.value?.galgame.nsfw)

  const galgameName = computed(() => {
    const g = data.value?.galgame
    return g?.trans_title || g?.origin_title || ''
  })

  const { t } = useLocaleText()
  const seo = computed(() => (data.value ? galgameDownloadSeo(data.value, t) : null))

  useHikariSeoMeta({
    title: () => seo.value?.title ?? t('common.downloads'),
    headerTitle: () => seo.value?.headerTitle ?? t('common.downloads'),
    description: () => seo.value?.description,
    card: { type: 'galgame', id: galgameId },
    schemaOrg: seo.value?.schema,
  })
</script>

<template>
  <Stack v-if="data" gap="none" class="-mt-(--app-header-height)">
    <GalgameBand :galgame="data.galgame" :title="galgameName" :heading="t('common.downloads')" />

    <Stack gap="lg" class="mx-auto w-full max-w-(--entry-container) px-4 py-8 lg:px-6">
      <GalgameDownloadsDisclaimer
        :links="data.galgame.external_links"
        :steam-apps="data.galgame.steam_apps"
        :dlsite="data.dlsite"
      />

      <GalgameDownloadsTabs :downloads="data.downloads" :patches="data.patches" />

      <Stack v-if="data.banners.fills.length" gap="lg" data-promo-slot="GALGAME_DOWNLOADS">
        <PromotionBanner
          v-for="(fill, index) in data.banners.fills"
          :key="fill.token"
          :fill="fill"
          :spot="index ? null : data.banners.token"
        />
      </Stack>
    </Stack>
    <PromotionSpot v-if="!data.banners.fills.length" :token="data.banners.token" />
  </Stack>
</template>

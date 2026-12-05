<script setup lang="ts">
  import { Callout, Inline, Link, Text } from '@hina-ui/vue'
  import { storeLinks } from '~/features/galgame/download'
  import type { GalgameDownloadsPageData } from '~~/server/api/pages/galgames/[id]/downloads.get'

  defineOptions({ name: 'GalgameDownloadsDisclaimer' })
  const props = defineProps<{
    links: GalgameDownloadsPageData['galgame']['external_links']
    steamApps: GalgameDownloadsPageData['galgame']['steam_apps']
    dlsite: GalgameDownloadsPageData['dlsite']
  }>()

  const { t } = useLocaleText()
  const stores = computed(() => {
    const sponsored = props.dlsite?.links[0]
    return storeLinks([
      ...(sponsored
        ? [{ name: 'dlsite', label: 'DLsite', url: sponsored.url, sponsored: true }]
        : []),
      ...props.links,
      ...props.steamApps.map(app => ({
        name: 'steam',
        label: 'Steam',
        url: `https://store.steampowered.com/app/${app.app_id}/`,
      })),
    ])
  })
</script>

<template>
  <Callout :title="t('galgame.downloads.disclaimer.title')">
    {{ t('galgame.downloads.disclaimer.body') }}
    <Inline v-if="stores.length" gap="sm" class="mt-2">
      <Text as="span" size="sm" tone="muted">{{ t('galgame.downloads.disclaimer.buy') }}</Text>
      <Link
        v-for="store in stores"
        :key="store.url"
        :href="store.url"
        target="_blank"
        :rel="'sponsored' in store ? 'sponsored noopener' : 'noreferrer'"
      >
        {{ store.label }}
      </Link>
    </Inline>
  </Callout>
</template>

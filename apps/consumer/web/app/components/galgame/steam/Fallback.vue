<script setup lang="ts">
  import { Button, Card, Inline, Text } from '@hina-ui/vue'
  import { ExternalLink, RotateCw } from '@lucide/vue'

  defineOptions({ name: 'GalgameSteamFallback' })
  const props = defineProps<{ appIds: number[]; failed: boolean }>()
  defineEmits<{ retry: [] }>()

  const { t } = useLocaleText()
  const links = computed(() =>
    props.appIds.map((appId, index) => ({
      appId,
      url: `https://store.steampowered.com/app/${appId}/`,
      label:
        props.appIds.length > 1
          ? t('galgame.steam.storePage', { index: index + 1 })
          : t('galgame.steam.open'),
    })),
  )
</script>

<template>
  <Card>
    <Inline gap="sm" align="center" justify="between" wrap>
      <Text as="p" size="sm" tone="muted">{{ t('galgame.steam.unavailable') }}</Text>

      <Inline gap="sm" align="center" wrap>
        <Button v-if="failed" variant="ghost" tone="neutral" size="sm" @click="$emit('retry')">
          <template #icon><RotateCw /></template>
          {{ t('common.retry') }}
        </Button>

        <Button
          v-for="link in links"
          :key="link.appId"
          as="a"
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
          variant="soft"
          tone="neutral"
          size="sm"
        >
          <template #icon><ExternalLink /></template>
          {{ link.label }}
        </Button>
      </Inline>
    </Inline>
  </Card>
</template>

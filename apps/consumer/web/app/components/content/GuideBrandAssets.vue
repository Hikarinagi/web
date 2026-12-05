<script setup lang="ts">
  import { Card, Center, Grid, Link, Stack, Text } from '@hina-ui/vue'

  defineOptions({ name: 'GuideBrandAssets' })

  const { t } = useLocaleText()
  const ASSETS = [
    {
      name: t('content.brand.icon.name'),
      file: '/brand/hikarinagi-icon.webp',
      usage: t('content.brand.icon.usage'),
      contain: false,
    },
    {
      name: t('content.brand.wordmark.name'),
      file: '/brand/hikarinagi-wordmark.svg',
      usage: t('content.brand.wordmark.usage'),
      contain: true,
    },
    {
      name: t('content.brand.lockup.name'),
      file: '/brand/hikarinagi-id-lockup.svg',
      usage: t('content.brand.lockup.usage'),
      contain: true,
    },
  ]
</script>

<template>
  <Grid :cols="1" class="gap-3 sm:grid-cols-3">
    <Card v-for="asset in ASSETS" :key="asset.file" class="flex flex-col gap-3 rounded-xl">
      <Center class="min-h-20 rounded-lg bg-subtle p-4">
        <HikariImage
          :src="asset.file"
          :alt="asset.name"
          :skeleton="false"
          :class="asset.contain ? 'h-6 w-auto' : 'size-12 rounded-lg'"
          image-class="size-full object-contain"
        />
      </Center>
      <Stack gap="none" align="start" class="gap-1">
        <Text as="span" size="sm" weight="medium">{{ asset.name }}</Text>
        <Text as="span" size="xs" tone="muted">{{ asset.usage }}</Text>
        <Link as="a" :href="asset.file" download class="font-mono text-xs break-all">
          {{ asset.file }}
        </Link>
      </Stack>
    </Card>
  </Grid>
</template>

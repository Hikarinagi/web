<script setup lang="ts">
  import { Inline, QRCode, Stack, Text } from '@hina-ui/vue'
  import appIcon from '~/assets/images/app/app-icon.webp'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'AppDownloadQrCode' })

  const props = defineProps<{ url: string | null; downloadable: boolean }>()

  const { t } = useLocaleText()
  const usable = computed(() => props.downloadable && Boolean(props.url))
</script>

<template>
  <Inline
    v-tooltip="usable ? null : t('app.download.comingSoon')"
    gap="md"
    align="center"
    :wrap="false"
    class="hidden lg:flex"
  >
    <QRCode
      :value="url ?? ''"
      :label="t('app.download.scanLabel')"
      :size="96"
      :logo="appIcon"
      :logo-size="20"
      :bordered="false"
      :class="cn('shadow-md', !usable && 'opacity-20 blur-hikari-2xs')"
    />
    <Stack gap="none">
      <Text as="span" size="xs" tone="muted" class="leading-relaxed">
        {{ t('app.download.scan') }}
      </Text>
      <Text as="span" size="xs" tone="muted" class="leading-relaxed">
        {{ t('app.download.android') }}
      </Text>
    </Stack>
  </Inline>
</template>

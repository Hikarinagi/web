<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import type { DownloadCards } from '~/features/download/types'

  defineOptions({ name: 'DownloadRules' })

  defineProps<{ status: DownloadCards }>()

  const { t } = useLocaleText()
</script>

<template>
  <Question :title="t('download.rules.title')" :aria-label="t('download.rules.label')" size="md">
    <Stack gap="md">
      <Text size="sm">
        {{
          t('download.rules.bands', {
            novel: status.novel_band_size,
            manga: status.manga_band_size,
          })
        }}
      </Text>
      <DownloadBandTable
        :novel-band="status.novel_band_size"
        :manga-band="status.manga_band_size"
      />
      <Text size="sm">
        {{
          t('download.rules.shared', {
            novel: status.novel_band_size,
            manga: status.manga_band_size,
          })
        }}
      </Text>
    </Stack>
  </Question>
</template>

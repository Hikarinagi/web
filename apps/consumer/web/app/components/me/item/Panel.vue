<script setup lang="ts">
  import { Card, Inline, Stack, Text } from '@hina-ui/vue'
  import type { ItemsPageData } from '~~/server/api/pages/me/items.get'

  defineOptions({ name: 'MeItemPanel' })

  defineProps<{ data: ItemsPageData; refresh: () => Promise<unknown> }>()
  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="lg">
    <Card>
      <Inline as="span" gap="xs" align="baseline">
        <HikariPoint class="size-5 self-center" aria-hidden="true" />
        <Text as="span" size="2xl" weight="semibold">{{ data.points }}</Text>
        <Inline as="span" gap="xs" align="center">
          <Text as="span" size="xs" tone="muted">{{ t('layout.userMenu.points') }}</Text>
          <Question :title="t('common.aboutPoints')" :tooltip="t('common.learnPoints')" size="lg">
            <CheckinHikariPointContent />
          </Question>
        </Inline>
      </Inline>
    </Card>

    <MeItemMakeUpCard :card="data.make_up_card" :points="data.points" :refresh="refresh" />
    <MeItemDownloadCard :card="data.download_card" :refresh="refresh" />
    <MeItemAiCredits :credits="data.ai_credits" :refresh="refresh" />
  </Stack>
</template>

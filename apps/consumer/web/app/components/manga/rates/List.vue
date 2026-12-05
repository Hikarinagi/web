<script setup lang="ts">
  import { Button, Card, Center, Divider, Stack, Text } from '@hina-ui/vue'
  import type { MangaRateListItem } from '~/features/manga/rate'

  defineOptions({ name: 'MangaRatesList' })
  defineProps<{
    items: MangaRateListItem[]
    mangaId: number
    total: number
    hasMore: boolean
    pending: boolean
    filtered: boolean
  }>()
  defineEmits<{ loadMore: [] }>()
  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="lg">
    <Card v-if="!items.length">
      <Text as="p" size="sm" tone="muted">
        {{ filtered ? t('common.rate.emptyFiltered') : t('common.noShortReviews') }}
      </Text>
    </Card>

    <Columns v-else>
      <MangaRatesItem v-for="r in items" :key="r.id" :rate="r" :manga-id="mangaId" />
    </Columns>

    <Center v-if="hasMore">
      <Button variant="outline" tone="neutral" :loading="pending" @click="$emit('loadMore')">
        {{ t('common.loadMore') }}
      </Button>
    </Center>
    <Divider v-else-if="items.length">{{ t('common.rate.shownAll', { total }) }}</Divider>
  </Stack>
</template>

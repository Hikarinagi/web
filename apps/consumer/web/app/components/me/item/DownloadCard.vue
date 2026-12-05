<script setup lang="ts">
  import { Empty, Image, Inline, Text, toast } from '@hina-ui/vue'
  import downloadCardUrl from '~/assets/images/novel-download-card.webp'
  import type { ItemsPageData } from '~~/server/api/pages/me/items.get'
  import { useDownloadCard } from '~/features/download/useDownloadCard'

  const props = defineProps<{
    card: ItemsPageData['download_card']
    refresh: () => Promise<unknown>
  }>()
  const { t } = useLocaleText()
  const { purchase } = useDownloadCard(
    () => props.card,
    async () => {
      await props.refresh()
      toast.success(t('me.item.downloadCard.added'))
    },
  )
</script>

<template>
  <MeItemEntry
    :name="t('common.downloadCard')"
    :image="downloadCardUrl"
    :description="t('me.item.downloadCard.description')"
    :available="card.available"
    :purchased="card.purchased"
    :price="card.price"
    :validity="t('common.permanent')"
    :action="t('common.buy')"
    @purchase="purchase"
  >
    <template #description-extra>
      <DownloadRules :status="card" />
    </template>
    <Empty
      v-if="!card.available"
      :description="t('me.item.downloadCard.empty')"
      :icon="false"
      size="sm"
      class="items-start p-0"
    />
    <Inline v-else justify="between" align="center" class="rounded-lg bg-subtle px-4 py-2.5">
      <Inline as="span" gap="xs" align="center">
        <Image
          :src="downloadCardUrl"
          :alt="t('common.downloadCard')"
          fit="contain"
          :lazy="false"
          :skeleton="false"
          :draggable="false"
          class="h-5 w-4"
          image-class="select-none"
        />
        <Text as="span" size="sm">{{ t('common.permanent') }}</Text>
      </Inline>
      <Text as="span" size="sm" tone="muted">
        {{ t('common.cardCount', { count: card.available }) }}
      </Text>
    </Inline>
  </MeItemEntry>
</template>

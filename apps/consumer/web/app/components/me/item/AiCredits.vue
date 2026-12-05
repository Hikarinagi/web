<script setup lang="ts">
  import { AI_CREDITS_IMAGE, useAiCredits } from '~/features/items/ai-credits'
  import type { ItemsPageData } from '~~/server/api/pages/me/items.get'

  const props = defineProps<{
    credits: ItemsPageData['ai_credits']
    refresh: () => Promise<unknown>
  }>()

  const { t } = useLocaleText()
  const { credits: current, purchase } = useAiCredits()
  watch(
    () => props.credits,
    next => (current.value = next),
    { immediate: true },
  )
</script>

<template>
  <MeItemEntry
    :name="t('items.aiCredits.name')"
    :image="AI_CREDITS_IMAGE.src"
    :description="t('items.aiCredits.description')"
    :purchased="credits.purchased"
    :price="credits.pack_price"
    :unit="t('items.aiCredits.unit')"
    :validity="t('common.permanent')"
    :action="t('common.buy')"
    @purchase="purchase(() => refresh())"
  >
    <AiCreditAmount
      :balance="credits.balance"
      :free="credits.free_left"
      class="text-2xl font-semibold tracking-tight"
    />
  </MeItemEntry>
</template>

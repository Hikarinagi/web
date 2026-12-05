<script setup lang="ts">
  import { Empty, Skeleton, Stack, Text } from '@hina-ui/vue'
  import { Sticker } from '@lucide/vue'
  import { useMySubscriptions } from '~/features/emoji/composables/useMySubscriptions'
  import { useUserEmojiCatalog } from '~/components/hikari-editor/plugins/emoji/composables/useUserEmojiCatalog'

  defineOptions({ name: 'EmojiSubscriptionList' })

  const store = useEmojiManageStore()
  const { subscriptions, loaded, refresh, remove } = useMySubscriptions()
  const { refresh: refreshCatalog } = useUserEmojiCatalog()
  const { confirm } = useHikariConfirm()
  const unsubscribingId = ref<number | null>(null)
  const { t } = useLocaleText()

  watch(
    () => store.open,
    next => {
      if (next) void refresh()
    },
  )

  async function performUnsubscribe(setId: number) {
    if (unsubscribingId.value !== null) return
    unsubscribingId.value = setId
    try {
      await hikariRequest<'/api/v3/emoji/my-subscriptions/{emojiSetId}', 'delete'>(
        '/api/v3/emoji/my-subscriptions/{emojiSetId}',
        { method: 'delete', path: { emojiSetId: setId } },
      )
      remove(setId)
      void refreshCatalog()
    } finally {
      unsubscribingId.value = null
    }
  }

  function onUnsubscribeRequest(id: number, name: string) {
    confirm({
      title: t('emoji.subscription.unsubscribe'),
      description: t('emoji.subscription.unsubscribeConfirm', { name }),
      confirmText: t('emoji.subscription.unsubscribe'),
      cancelText: t('common.keep'),
      onConfirm: () => performUnsubscribe(id),
    })
  }
</script>

<template>
  <Stack gap="none" class="gap-3">
    <Text as="p" size="sm" tone="muted">{{ t('emoji.subscription.intro') }}</Text>

    <Stack v-if="!loaded" gap="sm">
      <Skeleton class="h-16" />
      <Skeleton class="h-16" />
    </Stack>

    <Empty
      v-else-if="subscriptions.length === 0"
      size="sm"
      :title="t('emoji.subscription.empty')"
      :description="t('emoji.subscription.emptyHint')"
      class="rounded-lg border border-dashed border-line py-10"
    >
      <template #icon><Sticker /></template>
    </Empty>

    <EmojiSubscriptionItem
      v-for="sub in subscriptions"
      v-else
      :key="sub.id"
      :sub="sub"
      :unsubscribing="unsubscribingId === sub.id"
      @unsubscribe-request="onUnsubscribeRequest"
    />
  </Stack>
</template>

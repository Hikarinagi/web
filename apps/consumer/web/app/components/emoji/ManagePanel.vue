<script setup lang="ts">
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '@hina-ui/vue'

  defineOptions({ name: 'EmojiManagePanel' })

  const tab = ref<'owned' | 'subscriptions'>('owned')
  const { t } = useLocaleText()
</script>

<template>
  <Tabs v-model="tab" class="flex min-h-0 flex-1 flex-col">
    <TabsList :label="t('emoji.tabs.label')">
      <TabsTrigger value="owned">{{ t('emoji.tabs.owned') }}</TabsTrigger>
      <TabsTrigger value="subscriptions">{{ t('emoji.tabs.subscriptions') }}</TabsTrigger>
    </TabsList>
    <TabsContent value="owned" class="min-h-0 flex-1 pt-4">
      <EmojiOwnedList />
    </TabsContent>
    <TabsContent value="subscriptions" class="min-h-0 flex-1 pt-4">
      <EmojiSubscriptionList />
    </TabsContent>
  </Tabs>
</template>

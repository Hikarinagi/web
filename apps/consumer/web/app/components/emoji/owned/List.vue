<script setup lang="ts">
  import { Button, Empty, Inline, Skeleton, Stack, Text } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import { useMySets, type MyEmojiSet } from '~/features/emoji/composables/useMySets'
  import { useUserEmojiCatalog } from '~/components/hikari-editor/plugins/emoji/composables/useUserEmojiCatalog'

  defineOptions({ name: 'EmojiOwnedList' })

  const store = useEmojiManageStore()
  const { sets, loaded, refresh, replace, remove, prepend } = useMySets()
  const { refresh: refreshCatalog } = useUserEmojiCatalog()
  const createOpen = ref(false)
  const { t } = useLocaleText()

  watch(
    () => store.open,
    next => {
      if (next) void refresh()
    },
  )

  function onCreated(set: MyEmojiSet) {
    prepend(set)
    void refreshCatalog()
  }
  function onCatalogChanged() {
    void refreshCatalog()
  }
</script>

<template>
  <Stack gap="sm">
    <Inline justify="between" align="center" gap="sm" :wrap="false">
      <Text size="sm" tone="muted">
        {{ t('emoji.owned.intro') }}
      </Text>
      <Button size="sm" class="shrink-0" @click="createOpen = true">
        <template #icon><Plus /></template>
        {{ t('emoji.owned.create') }}
      </Button>
    </Inline>

    <Stack v-if="!loaded" gap="sm">
      <Skeleton v-for="index in 2" :key="index" class="h-20" />
    </Stack>

    <Empty v-else-if="sets.length === 0" size="sm" :title="t('emoji.owned.empty')" />

    <EmojiOwnedSet
      v-for="set in sets"
      v-else
      :key="set.id"
      :set="set"
      @replace="replace"
      @remove="remove"
      @catalog-changed="onCatalogChanged"
    />
    <EmojiSetCreateDialog v-model:open="createOpen" @created="onCreated" />
  </Stack>
</template>

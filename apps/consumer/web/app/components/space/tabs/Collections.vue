<script setup lang="ts">
  import { Button, Inline, SimpleGrid, Stack, Text } from '@hina-ui/vue'
  import { Bookmark, Plus } from '@lucide/vue'
  import { useCollectionManage } from '~/features/favorite/composables/useCollectionManage'
  import type { SpaceCollectionCard } from '~/features/space/space'

  defineOptions({ name: 'SpaceTabsCollections' })

  const props = defineProps<{
    userId: number
    isSelf: boolean
    collections: SpaceCollectionCard[]
  }>()

  const { collections, dialogOpen, editing, openCreate, openEdit, onSaved, confirmRemove } =
    useCollectionManage(props.collections)

  const { t } = useLocaleText()

  const emptyText = computed(() =>
    props.isSelf ? t('space.collections.empty.self') : t('space.collections.empty.other'),
  )
</script>

<template>
  <Stack gap="md" class="pt-2">
    <Inline v-if="collections.length || isSelf" gap="sm" justify="between">
      <Text size="sm" tone="muted">
        {{ t('space.collections.count', { count: collections.length }) }}
      </Text>
      <Button v-if="isSelf" size="sm" @click="openCreate">
        <template #icon><Plus /></template>
        {{ t('common.collection.create') }}
      </Button>
    </Inline>

    <SimpleGrid v-if="collections.length" min="11rem" gap="md">
      <SpaceFavoriteCollectionCard
        v-for="collection in collections"
        :key="collection.id"
        :collection="collection"
        :owner-id="userId"
        :is-self="isSelf"
        @edit="openEdit(collection)"
        @delete="confirmRemove(collection)"
      />
    </SimpleGrid>

    <SpaceEmptyState v-else :icon="Bookmark" :text="emptyText" />

    <SpaceFavoriteEditDialog
      v-if="isSelf"
      v-model:visible="dialogOpen"
      :collection="editing"
      @saved="onSaved"
    />
  </Stack>
</template>

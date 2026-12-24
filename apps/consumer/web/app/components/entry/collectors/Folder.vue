<script setup lang="ts">
  import { Card, Inline, Ripple, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { timeFromNow } from '#imports'
  import { collectionPath, type CollectorFolder } from '~/features/entry/collectors'

  defineOptions({ name: 'EntryCollectorsFolder' })
  defineProps<{ folder: CollectorFolder }>()

  const { t } = useLocaleText()
</script>

<template>
  <Card
    :as="NuxtLink"
    :to="collectionPath(folder.owner.id, folder.id)"
    class="hn-state-layer hn-interactive hn-press-lg"
  >
    <Ripple />
    <Stack gap="sm">
      <Inline gap="sm" align="center" :wrap="false">
        <Avatar :user="folder.owner" card class="size-6! shrink-0" />
        <UserName :user="folder.owner" :handle="false" class="min-w-0 flex-1 text-sm font-medium" />
        <Text as="span" size="xs" tone="muted" class="shrink-0">
          {{ timeFromNow(folder.collected_at) }}
        </Text>
      </Inline>
      <Inline gap="md" align="center" :wrap="false" class="h-14">
        <Stack gap="xs" class="min-w-0 flex-1">
          <Text weight="semibold" truncate>{{ folder.name }}</Text>
          <Text size="xs" tone="muted">
            {{ t('common.itemCount', { count: folder.item_count }) }}
          </Text>
        </Stack>
        <Inline v-if="folder.covers.length" gap="xs" :wrap="false" class="shrink-0">
          <HikariImage
            v-for="cover in folder.covers"
            :key="cover.id"
            :src="cover"
            alt=""
            class="h-14 w-10 rounded-sm bg-inset"
            image-class="size-full object-cover"
            :processing="{ width: 120, height: 168, fit: 'cover', quality: 78 }"
          />
        </Inline>
      </Inline>
    </Stack>
  </Card>
</template>

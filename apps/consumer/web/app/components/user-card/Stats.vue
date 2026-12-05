<script setup lang="ts">
  import { Inline, Text } from '@hina-ui/vue'
  import { Users } from '@lucide/vue'
  import { useUserCardFollow } from './composables/useUserCardFollow'
  import type { UserCardData } from './composables/useUserCard'

  defineProps<{
    user: UserCardData
  }>()

  const { followerCount } = useUserCardFollow()
  const { t } = useLocaleText()
</script>

<template>
  <Inline align="center" gap="sm" class="mt-3 text-muted">
    <Users class="size-3.5" />
    <Text as="span" size="xs" tone="muted">
      <Text as="strong" size="xs" weight="semibold" class="text-fg">
        {{ user.following_count }}
      </Text>
      {{ t('common.follow') }}
    </Text>
    <Text as="span" size="xs" tone="muted">
      <Text as="strong" size="xs" weight="semibold" class="text-fg">{{ followerCount }}</Text>
      {{ t('common.followers') }}
    </Text>
  </Inline>
</template>

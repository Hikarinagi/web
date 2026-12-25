<script setup lang="ts">
  import { Inline, Stack, Text } from '@hina-ui/vue'
  import type { SpaceFollowPage } from '~/features/space/space'
  import { displayName } from '~/utils/user'

  defineOptions({ name: 'SpaceTabsFollowsUserRow' })
  defineProps<{ user: SpaceFollowPage['items'][number] }>()

  const auth = useAuthStore()
</script>

<template>
  <Inline gap="sm" :wrap="false" class="border-b border-line py-3 last:border-b-0">
    <NuxtLink :to="`/space/${user.id}`" class="flex min-w-0 flex-1 items-center gap-3">
      <Avatar
        :user="user"
        card
        class="size-11! shrink-0"
        :processing="{ width: 88, height: 88, fit: 'cover', quality: 86 }"
      />
      <Stack gap="none" class="min-w-0">
        <Text weight="medium" truncate>{{ displayName(user) }}</Text>
        <Text v-if="displayName(user) !== user.name" size="xs" tone="muted" truncate>
          @{{ user.name }}
        </Text>
      </Stack>
    </NuxtLink>
    <CommunityFollowButton
      v-if="user.id !== auth.user?.id"
      :user-id="user.id"
      :initial-following="user.is_following"
    />
  </Inline>
</template>

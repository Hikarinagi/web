<script setup lang="ts">
  import { UserCheck, UserPlus } from '@lucide/vue'
  import { useUserCardFollow } from './composables/useUserCardFollow'

  defineOptions({ inheritAttrs: false })

  const { isFollowing, toggling, confirmOpen, toggleFollow, unfollow } = useUserCardFollow()
  const { t } = useLocaleText()
</script>

<template>
  <Button
    login-required
    v-bind="$attrs"
    :variant="isFollowing ? 'soft' : 'solid'"
    :tone="isFollowing ? 'neutral' : 'accent'"
    :loading="toggling"
    pill
    @click="toggleFollow"
  >
    <template #icon>
      <component :is="isFollowing ? UserCheck : UserPlus" />
    </template>
    {{ isFollowing ? t('common.following') : t('common.follow') }}
  </Button>

  <UserUnfollowDialog v-model:open="confirmOpen" :confirm="unfollow" />
</template>

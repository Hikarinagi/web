<script setup lang="ts">
  import { AlertDialog } from '@hina-ui/vue'
  import { Plus, UserCheck } from '@lucide/vue'
  import { useEntityFollow, type FollowedKind } from '~/features/entity/follow'

  defineOptions({ name: 'EntityFollowButton', inheritAttrs: false })

  const props = withDefaults(
    defineProps<{
      kind: FollowedKind
      entityId: number
      name: string
      initial?: boolean
      size?: 'sm' | 'md' | 'lg'
      quiet?: boolean
    }>(),
    { initial: false, size: 'sm', quiet: false },
  )

  const { t } = useLocaleText()
  const { following, pending, confirmOpen, apply } = useEntityFollow(
    props.kind,
    props.entityId,
    () => props.initial,
  )

  function toggle() {
    if (following.value) confirmOpen.value = true
    else void apply(true, props.name)
  }
</script>

<template>
  <Button
    login-required
    v-bind="$attrs"
    :size="size"
    :variant="following || quiet ? 'soft' : 'solid'"
    :tone="following ? 'neutral' : 'accent'"
    :loading="pending"
    class="shrink-0"
    @click="toggle"
  >
    <template #icon>
      <component :is="following ? UserCheck : Plus" />
    </template>
    {{ following ? t('common.following') : t('common.follow') }}
  </Button>

  <AlertDialog
    v-model:open="confirmOpen"
    :title="t('common.unfollow')"
    :description="t('entity.follow.unfollow', { name })"
    :confirm-text="t('common.unfollow')"
    :cancel-text="t('common.thinkAgain')"
    @confirm="apply(false, name)"
  />
</template>

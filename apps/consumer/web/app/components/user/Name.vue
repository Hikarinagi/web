<script setup lang="ts">
  import { Inline, Text } from '@hina-ui/vue'
  import { cn } from '~/utils/cn'
  import { displayName, isAutoUsername, type NamedUser } from '~/utils/user'

  defineOptions({ name: 'UserName', inheritAttrs: false })

  withDefaults(
    defineProps<{
      user?: NamedUser | null
      handle?: boolean
      fallback?: string
      handleClass?: string
      full?: boolean
    }>(),
    { user: null, handle: true, fallback: undefined, handleClass: '' },
  )

  const attrs = useAttrs()
  const { t } = useLocaleText()
</script>

<template>
  <Inline
    as="span"
    gap="xs"
    align="baseline"
    :wrap="false"
    :class="cn('min-w-0', attrs.class as string)"
  >
    <Text as="span" size="inherit" tone="inherit" weight="inherit" truncate class="min-w-0">
      {{ user ? displayName(user) : (fallback ?? t('common.anonymous')) }}
    </Text>
    <Text
      v-if="user && handle && !isAutoUsername(user.name) && displayName(user) !== user.name"
      as="span"
      size="inherit"
      tone="muted"
      :class="cn('shrink-0', !full && 'hidden sm:inline', handleClass)"
    >
      @{{ user.name }}
    </Text>
  </Inline>
</template>

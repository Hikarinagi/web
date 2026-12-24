<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import type { NavArt } from '~/features/layout/cards'

  defineOptions({ name: 'LayoutNavTile' })
  defineProps<{ to: string; label: string; icon?: Component; art?: NavArt; active?: boolean }>()
</script>

<template>
  <NuxtLink
    :to="to"
    :aria-current="active ? 'page' : undefined"
    class="group flex min-w-0 flex-1 hn-interactive flex-col gap-1.5 rounded-lg"
  >
    <Stack
      gap="none"
      aria-hidden="true"
      :class="
        cn('relative h-15 overflow-hidden rounded-lg', active ? 'bg-accent-soft' : 'bg-subtle')
      "
    >
      <LayoutNavArt :art="art" :icon="icon" compact />
    </Stack>
    <Text
      size="sm"
      :class="active ? 'font-medium text-accent-text' : 'text-muted group-hover:text-fg'"
    >
      {{ label }}
    </Text>
  </NuxtLink>
</template>

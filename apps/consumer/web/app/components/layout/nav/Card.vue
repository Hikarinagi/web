<script setup lang="ts">
  import { NavigationMenuLink, Stack, Text } from '@hina-ui/vue'

  defineOptions({ name: 'LayoutNavCard' })
  defineProps<{ to: string; label: string; note: string; active?: boolean }>()
</script>

<template>
  <NavigationMenuLink
    as-child
    :active="active"
    :class="
      cn(
        'w-48 flex-col items-stretch gap-0 overflow-hidden rounded-xl p-0',
        active ? 'bg-accent-soft' : 'bg-subtle',
      )
    "
  >
    <NuxtLink :to="to">
      <Stack gap="none" aria-hidden="true" class="relative h-28 overflow-hidden"><slot /></Stack>
      <Stack gap="none" class="px-3 py-2.5">
        <Text weight="semibold" :class="active ? 'text-accent-text' : 'text-fg'">{{ label }}</Text>
        <Text size="xs" tone="muted" truncate class="font-normal">{{ note }}</Text>
      </Stack>
    </NuxtLink>
  </NavigationMenuLink>
</template>

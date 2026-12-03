<script setup lang="ts">
  import { Inline, Stack } from '@hina-ui/vue'
  import type { RouteLocationRaw } from 'vue-router'
  import { NuxtLink } from '#components'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiEditorRow' })

  const props = defineProps<{
    label: string
    to?: RouteLocationRaw
    state?: 'created' | 'changed' | 'deleted' | null
    active?: boolean
  }>()
  const emit = defineEmits<{ open: [] }>()
  defineSlots<{
    default: () => unknown
    leading?: () => unknown
    trailing?: () => unknown
    menu?: () => unknown
    below?: () => unknown
  }>()
</script>

<template>
  <Stack
    gap="none"
    :class="
      cn(
        'hn-state-layer relative min-w-0 hn-interactive rounded-lg px-2 py-2 hn-press-lg',
        state === 'deleted'
          ? 'bg-danger-soft'
          : state === 'created'
            ? 'bg-success-soft'
            : state === 'changed' && 'bg-accent-soft',
        active && 'bg-accent-soft ring-1 ring-accent ring-inset',
      )
    "
  >
    <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
      <Inline
        v-if="$slots.leading"
        gap="xs"
        align="center"
        :wrap="false"
        class="relative z-1 shrink-0"
      >
        <slot name="leading" />
      </Inline>
      <Inline
        :as="props.to ? NuxtLink : 'button'"
        :to="props.to"
        :type="props.to ? undefined : 'button'"
        :aria-label="label"
        :aria-current="active ? 'true' : undefined"
        gap="md"
        align="center"
        :wrap="false"
        class="min-w-0 flex-1 rounded-md text-start hn-focus-ring after:absolute after:inset-0 after:rounded-lg"
        @click="props.to ? undefined : emit('open')"
      >
        <slot />
      </Inline>
      <Inline
        v-if="$slots.trailing"
        gap="xs"
        align="center"
        :wrap="false"
        class="relative z-1 shrink-0"
      >
        <slot name="trailing" />
      </Inline>
      <Inline v-if="$slots.menu" align="center" :wrap="false" class="relative z-1 shrink-0">
        <slot name="menu" />
      </Inline>
    </Inline>
    <slot name="below" />
  </Stack>
</template>

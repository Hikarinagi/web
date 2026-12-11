<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'

  defineOptions({ name: 'GalgameAmbient' })
  defineProps<{ glow?: string }>()
</script>

<template>
  <Stack
    gap="none"
    class="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-(--ambient-height) mask-(--ambient-fade) opacity-(--tone-glow) transition-opacity duration-700 dark:flex"
  >
    <Transition
      enter-active-class="transition-opacity duration-700"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-700"
      leave-to-class="opacity-0"
    >
      <Stack
        :key="glow"
        gap="none"
        class="absolute inset-0 bg-cover bg-center"
        :style="{ backgroundImage: glow ? `url(${glow})` : undefined }"
      />
    </Transition>
  </Stack>
  <Stack
    gap="none"
    class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-(--ambient-height) bg-(--tone-soft) mask-(--ambient-fade) dark:hidden"
  />
</template>

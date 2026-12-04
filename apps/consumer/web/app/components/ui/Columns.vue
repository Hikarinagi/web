<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'HikariColumns' })

  const props = withDefaults(defineProps<{ count?: 2 | 3; class?: string }>(), { count: 2 })

  const rootClass = computed(() =>
    cn(
      'block gap-4',
      props.count === 3 ? 'md:columns-2 xl:columns-3' : 'md:columns-2',
      props.class,
    ),
  )
</script>

<template>
  <Stack gap="none" :class="rootClass"><slot /></Stack>
</template>

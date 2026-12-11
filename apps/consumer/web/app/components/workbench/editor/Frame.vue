<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { EDITOR_WIDTH } from '~/features/workbench/composables/useEditorWidth'

  const root = useTemplateRef<ComponentPublicInstance>('root')
  const { width } = useElementSize(() => root.value?.$el as HTMLElement | undefined)
  provide(EDITOR_WIDTH, width)
</script>

<template>
  <Stack ref="root" gap="none" class="@container h-full min-h-0">
    <slot />
  </Stack>
</template>

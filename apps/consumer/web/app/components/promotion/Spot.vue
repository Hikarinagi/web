<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'

  defineOptions({ name: 'PromotionSpot' })
  const props = defineProps<{ token: string | null }>()

  const root = useTemplateRef<ComponentPublicInstance>('root')
  usePromoView(root, () => props.token, { edge: 'top' })
</script>

<template>
  <Stack ref="root" gap="none" aria-hidden="true" />
</template>

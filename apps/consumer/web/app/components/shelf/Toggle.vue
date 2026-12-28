<script setup lang="ts">
  import { BookCheck, BookPlus } from '@lucide/vue'
  import type { useShelf } from '~/features/shelf/useShelf'

  defineOptions({ name: 'ShelfToggle' })

  const props = defineProps<{ shelf: ReturnType<typeof useShelf> }>()
  const { added, pending } = props.shelf
  const { t } = useLocaleText()
</script>

<template>
  <IconButton
    login-required
    :label="added ? t('shelf.in') : t('shelf.add')"
    :variant="added ? 'soft' : 'ghost'"
    :tone="added ? 'accent' : 'neutral'"
    :aria-pressed="added"
    :loading="pending"
    @click="added ? shelf.remove() : shelf.add()"
  >
    <BookCheck v-if="added" aria-hidden="true" />
    <BookPlus v-else aria-hidden="true" />
  </IconButton>
</template>

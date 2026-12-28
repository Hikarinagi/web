<script setup lang="ts">
  import { BookCheck, BookPlus } from '@lucide/vue'
  import type { useShelf } from '~/features/shelf/useShelf'

  defineOptions({ name: 'ShelfButton' })

  const props = defineProps<{ shelf: ReturnType<typeof useShelf> }>()
  const { added, pending } = props.shelf
  const { t } = useLocaleText()
</script>

<template>
  <Button
    login-required
    :variant="added ? 'soft' : 'outline'"
    tone="neutral"
    :loading="pending"
    :aria-pressed="added"
    @click="added ? shelf.remove() : shelf.add()"
  >
    <template #icon>
      <BookCheck v-if="added" />
      <BookPlus v-else />
    </template>
    {{ added ? t('shelf.in') : t('shelf.add') }}
  </Button>
</template>

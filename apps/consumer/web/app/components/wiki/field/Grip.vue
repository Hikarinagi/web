<script setup lang="ts">
  import { IconButton } from '@hina-ui/vue'
  import { GripVertical } from '@lucide/vue'

  defineOptions({ name: 'WikiFieldGrip' })

  defineProps<{ disabled?: boolean }>()
  const emit = defineEmits<{ step: [delta: -1 | 1] }>()
  const { t } = useLocaleText()

  function key(event: KeyboardEvent) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    emit('step', event.key === 'ArrowUp' ? -1 : 1)
  }
</script>

<template>
  <IconButton
    data-drag
    :label="t('wiki.sort.drag')"
    :tooltip="false"
    variant="ghost"
    tone="neutral"
    size="xs"
    :disabled="disabled"
    class="cursor-grab touch-none text-faint"
    @keydown="key"
  >
    <GripVertical />
  </IconButton>
</template>

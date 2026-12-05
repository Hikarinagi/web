<script setup lang="ts">
  import { AlertDialog, DropdownMenu, DropdownMenuItem, IconButton } from '@hina-ui/vue'
  import { Ellipsis, Eraser, Trash2 } from '@lucide/vue'

  defineOptions({ name: 'WorkRateDangerActions' })

  const props = defineProps<{
    clear: () => Promise<void>
    remove: () => Promise<void>
    disabled?: boolean
  }>()

  const clearOpen = ref(false)
  const removeOpen = ref(false)
  const { t } = useLocaleText()

  function keepFocus(event: Event) {
    if (clearOpen.value || removeOpen.value) event.preventDefault()
  }
</script>

<template>
  <DropdownMenu
    :label="t('common.moreActions')"
    side="top"
    align="start"
    @close-auto-focus="keepFocus"
  >
    <IconButton
      :label="t('common.moreActions')"
      tooltip
      variant="ghost"
      tone="neutral"
      :disabled="disabled"
    >
      <Ellipsis />
    </IconButton>
    <template #content>
      <DropdownMenuItem @select="clearOpen = true">
        <template #icon><Eraser /></template>
        {{ t('work.rate.clear') }}
      </DropdownMenuItem>
      <DropdownMenuItem tone="danger" @select="removeOpen = true">
        <template #icon><Trash2 /></template>
        {{ t('work.status.remove') }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>

  <AlertDialog
    v-model:open="clearOpen"
    :title="t('work.rate.clear')"
    :description="t('work.rate.clearConfirm')"
    :confirm-text="t('common.clear')"
    :cancel-text="t('common.thinkAgain')"
    @confirm="props.clear"
  />
  <AlertDialog
    v-model:open="removeOpen"
    :title="t('work.status.remove')"
    :description="t('work.status.removeConfirm')"
    tone="danger"
    :confirm-text="t('common.remove')"
    :cancel-text="t('common.thinkAgain')"
    @confirm="props.remove"
  />
</template>

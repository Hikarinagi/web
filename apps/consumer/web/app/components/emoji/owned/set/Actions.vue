<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, IconButton, Inline } from '@hina-ui/vue'
  import { Lock, Unlock, Ellipsis, Pencil, Trash2 } from '@lucide/vue'

  defineOptions({ name: 'EmojiOwnedSetActions' })

  const props = defineProps<{
    visibilityPublic: boolean
    togglingVisibility: boolean
    deleting: boolean
  }>()
  const emit = defineEmits<{
    'update:visibilityPublic': [value: boolean]
    'edit-request': []
    'delete-request': []
  }>()

  const { t } = useLocaleText()
</script>

<template>
  <Inline align="center" gap="sm" :wrap="false" class="shrink-0">
    <IconButton :label="t('emoji.set.edit')" tooltip side="top" @click="emit('edit-request')">
      <Pencil />
    </IconButton>

    <DropdownMenu :label="t('emoji.set.actions')" align="end" class="w-44">
      <IconButton :label="t('common.moreActions')" tooltip side="top" :disabled="deleting">
        <Ellipsis />
      </IconButton>
      <template #content>
        <DropdownMenuItem
          :disabled="togglingVisibility"
          @select="emit('update:visibilityPublic', !props.visibilityPublic)"
        >
          <template #icon>
            <component :is="visibilityPublic ? Lock : Unlock" />
          </template>
          {{ visibilityPublic ? t('emoji.set.makePrivate') : t('emoji.set.makePublic') }}
        </DropdownMenuItem>
        <DropdownMenuItem tone="danger" :disabled="deleting" @select="emit('delete-request')">
          <template #icon><Trash2 /></template>
          {{ t('emoji.set.delete') }}
        </DropdownMenuItem>
      </template>
    </DropdownMenu>
  </Inline>
</template>

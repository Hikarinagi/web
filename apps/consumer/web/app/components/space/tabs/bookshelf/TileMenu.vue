<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, IconButton } from '@hina-ui/vue'
  import { BookX, EllipsisVertical, Info } from '@lucide/vue'
  import { useShelfChange } from '~/features/shelf/useShelfChange'
  import type { ShelfWork } from '~/features/shelf/work'

  defineOptions({ name: 'SpaceTabsBookshelfTileMenu', inheritAttrs: false })
  const props = defineProps<{ work: ShelfWork }>()
  const emit = defineEmits<{ changed: [] }>()

  const { t } = useLocaleText()
  const { pending, remove } = useShelfChange(
    () => props.work,
    () => emit('changed'),
  )
</script>

<template>
  <DropdownMenu :label="t('common.moreActions')" align="end" class="w-40">
    <IconButton
      v-bind="$attrs"
      :label="t('common.moreActions')"
      :tooltip="false"
      size="sm"
      variant="ghost"
      tone="neutral"
      :loading="pending"
      class="transition-opacity md:opacity-0 md:group-hover/tile:opacity-100 md:focus-visible:opacity-100 md:data-[state=open]:opacity-100"
    >
      <EllipsisVertical />
    </IconButton>
    <template #content>
      <DropdownMenuItem @select="navigateTo(work.to)">
        <template #icon><Info /></template>
        {{ t('space.bookshelf.details') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="remove">
        <template #icon><BookX /></template>
        {{ t('space.bookshelf.remove') }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

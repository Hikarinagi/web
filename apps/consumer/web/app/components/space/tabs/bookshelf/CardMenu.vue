<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, IconButton, toast } from '@hina-ui/vue'
  import { BookX, EllipsisVertical } from '@lucide/vue'

  defineOptions({ name: 'SpaceTabsBookshelfCardMenu' })

  const props = defineProps<{ kind: 'manga' | 'novel'; workId: number }>()
  const emit = defineEmits<{ removed: [] }>()

  const { t } = useLocaleText()
  const removing = ref(false)

  async function remove() {
    removing.value = true
    try {
      if (props.kind === 'manga') {
        await hikariRequest<'/api/v3/reader/me/manga/reading/{manga_id}', 'delete'>(
          '/api/v3/reader/me/manga/reading/{manga_id}',
          { method: 'DELETE', path: { manga_id: props.workId } },
        )
      } else {
        await hikariRequest<'/api/v3/reader/me/reading/{light_novel_id}', 'delete'>(
          '/api/v3/reader/me/reading/{light_novel_id}',
          { method: 'DELETE', path: { light_novel_id: props.workId } },
        )
      }
      toast.success(t('space.bookshelf.removed'))
      emit('removed')
    } finally {
      removing.value = false
    }
  }
</script>

<template>
  <DropdownMenu :label="t('common.moreActions')" align="end" class="w-40">
    <IconButton
      :label="t('common.moreActions')"
      size="sm"
      variant="ghost"
      tone="neutral"
      :loading="removing"
    >
      <EllipsisVertical />
    </IconButton>
    <template #content>
      <DropdownMenuItem @select="remove">
        <template #icon><BookX /></template>
        {{ t('space.bookshelf.remove') }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

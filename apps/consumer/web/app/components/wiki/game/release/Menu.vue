<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, IconButton } from '@hina-ui/vue'
  import { Ellipsis } from '@lucide/vue'

  defineOptions({ name: 'WikiGameReleaseMenu' })

  defineProps<{ release: number; deleted: boolean; deletable: boolean }>()
  const emit = defineEmits<{ erase: [on: boolean]; drop: [] }>()
  const { t } = useLocaleText()
</script>

<template>
  <DropdownMenu align="end">
    <IconButton :label="t('common.moreActions')" variant="ghost" tone="neutral" size="sm">
      <Ellipsis />
    </IconButton>
    <template #content>
      <DropdownMenuItem :disabled="release < 0" @select="navigateTo(`/entries/${release}/merge`)">
        {{ t('wiki.frame.merge') }}
      </DropdownMenuItem>
      <DropdownMenuSeparator v-if="release < 0 || deletable" />
      <DropdownMenuItem v-if="release < 0" @select="emit('drop')">
        {{ t('wiki.release.discard') }}
      </DropdownMenuItem>
      <template v-else-if="deletable">
        <DropdownMenuItem v-if="deleted" @select="emit('erase', false)">
          {{ t('wiki.frame.undoDelete') }}
        </DropdownMenuItem>
        <DropdownMenuItem v-else tone="danger" @select="emit('erase', true)">
          {{ t('common.delete') }}
        </DropdownMenuItem>
      </template>
    </template>
  </DropdownMenu>
</template>

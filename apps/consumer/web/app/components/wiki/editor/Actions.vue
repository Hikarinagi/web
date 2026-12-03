<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, IconButton } from '@hina-ui/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import { Ellipsis } from '@lucide/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EditableEntry } from '~/features/wiki/editor/draft'
  import { readerPath } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiEditorActions' })

  const props = defineProps<{ entry: EditableEntry }>()
  const { t } = useLocaleText()
  const nav = usePageNav()
  const { can } = useCreatorPermissions()
  const patrol = computed(() => can(WIKI_PERMISSIONS.PATROL))
  const deletable = computed(() => can(WIKI_PERMISSIONS.DELETE))
  const editor = inject(ENTRY_EDITOR)!
  const marked = computed(() => props.entry.id in editor.draft.value.deleted)
  const reader = computed(() => readerPath(props.entry.resource))
</script>

<template>
  <WikiEditorWatch :entry="entry.id" />
  <DropdownMenu align="start">
    <IconButton :label="t('wiki.frame.more')" variant="outline" tone="neutral" size="sm">
      <Ellipsis />
    </IconButton>
    <template #content>
      <DropdownMenuItem v-if="reader" @select="navigateTo(reader, { open: { target: '_blank' } })">
        {{ t('wiki.frame.reader') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="nav.push(`/entries/${entry.id}/history`)">
        {{ t('wiki.frame.allHistory') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="nav.push(`/entries/${entry.id}/merge`)">
        {{ t('wiki.frame.merge') }}
      </DropdownMenuItem>
      <DropdownMenuSeparator v-if="patrol || deletable" />
      <DropdownMenuItem v-if="patrol" @select="nav.query({ panel: 'protect' })">
        {{ entry.protection ? t('wiki.frame.unprotect') : t('wiki.frame.protect') }}
      </DropdownMenuItem>
      <template v-if="deletable">
        <DropdownMenuItem v-if="entry.deleted" @select="nav.query({ panel: 'restore' })">
          {{ t('wiki.frame.restore') }}
        </DropdownMenuItem>
        <DropdownMenuItem v-else-if="marked" @select="editor.erase(entry.id, false)">
          {{ t('wiki.frame.undoDelete') }}
        </DropdownMenuItem>
        <DropdownMenuItem v-else tone="danger" @select="editor.erase(entry.id, true)">
          {{ t('wiki.frame.delete') }}
        </DropdownMenuItem>
      </template>
    </template>
  </DropdownMenu>
</template>

<script setup lang="ts">
  import { Alert, Button, Text } from '@hina-ui/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import type { ComputedRef } from 'vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EditableEntry } from '~/features/wiki/editor/draft'
  import type { EditorPanel } from '~/features/wiki/editor/route'

  defineOptions({ name: 'WikiEditorPanels' })

  const props = defineProps<{
    entry: EditableEntry
    panel: EditorPanel | null
  }>()
  const emit = defineEmits<{ changed: [] }>()
  const nav = usePageNav()
  const { can } = useCreatorPermissions()
  const patrol = computed(() => can(WIKI_PERMISSIONS.PATROL))
  const deletable = computed(() => can(WIKI_PERMISSIONS.DELETE))
  const active = usePageActive()
  const editor = inject(ENTRY_EDITOR)!
  const marked = computed(() => props.entry.id in editor.draft.value.deleted)

  const opened = (panel: EditorPanel, allowed: ComputedRef<boolean>) =>
    computed({
      get: () => active.value && props.panel === panel && allowed.value,
      set: next => {
        if (!next) void nav.close(['panel'])
      },
    })
  const protecting = opened('protect', patrol)
  const restoring = opened('restore', deletable)
  const until = computed(() => props.entry.protection?.until?.slice(0, 10) ?? null)
  const { t } = useLocaleText()
</script>

<template>
  <Alert :open="Boolean(entry.protection)" tone="warning" :title="t('wiki.editor.protected')">
    <Text size="sm">
      {{ entry.protection?.reason }}{{ until ? t('wiki.editor.protectedUntil', { until }) : '' }}
    </Text>
  </Alert>
  <Alert :open="entry.deleted" tone="danger" :title="t('wiki.editor.deleted')">
    <template v-if="deletable" #actions>
      <Button variant="soft" tone="danger" size="sm" @click="nav.query({ panel: 'restore' })">
        {{ t('wiki.editor.restoreEntry') }}
      </Button>
    </template>
  </Alert>
  <Alert :open="marked" tone="danger" :title="t('wiki.editor.markedDelete')">
    <template #actions>
      <Button variant="soft" tone="danger" size="sm" @click="editor.erase(entry.id, false)">
        {{ t('wiki.frame.undoDelete') }}
      </Button>
    </template>
  </Alert>
  <WikiEditorProtect v-model:open="protecting" :entry="entry" @done="emit('changed')" />
  <WikiEditorRestore v-model:open="restoring" :entry="entry" @done="emit('changed')" />
  <WikiEditorMove />
  <WikiEditorPicks :entry="entry" :panel="panel" />
  <WikiOrganizationPicks :entry="entry" :panel="panel" />
</template>

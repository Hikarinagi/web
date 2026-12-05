<script setup lang="ts">
  import {
    Button,
    DataTable,
    Empty,
    IconButton,
    Inline,
    SearchInput,
    Tag,
    Text,
    type DataTableColumn,
  } from '@hina-ui/vue'
  import { Import, Pencil, Plus, Trash2 } from '@lucide/vue'
  import type { BackendNovelTerm } from '~/features/workbench/workbench'

  defineProps<{ projectId: number; terms: BackendNovelTerm[]; editable: boolean }>()
  const emit = defineEmits<{ changed: [] }>()
  const { t } = useLocaleText()

  const { confirm } = useHikariConfirm()
  const filter = ref('')
  const formOpen = ref(false)
  const importOpen = ref(false)
  const editing = ref<BackendNovelTerm | null>(null)

  const columns: DataTableColumn<BackendNovelTerm>[] = [
    { key: 'source', label: t('common.originalText'), field: 'source', sortable: true },
    { key: 'target', label: t('workbench.glossary.table.target'), field: 'target' },
    { key: 'kind', label: t('common.type'), filterable: false },
    { key: 'creator', label: t('workbench.glossary.table.creator'), filterable: false },
    { key: 'actions', label: '', filterable: false, pin: 'end' },
  ]

  function openForm(term: BackendNovelTerm | null) {
    editing.value = term
    formOpen.value = true
  }

  function confirmRemove(term: BackendNovelTerm) {
    confirm({
      title: t('workbench.glossary.table.remove'),
      description: t('workbench.glossary.table.removeConfirm', { source: term.source }),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      tone: 'danger',
      onConfirm: async () => {
        await hikariRequest('/api/v3/novel-terms/{term_id}', {
          method: 'delete',
          path: { term_id: term.id },
        })
        emit('changed')
      },
    })
  }
</script>

<template>
  <DataTable
    v-model:filter="filter"
    :rows="terms"
    :columns="columns"
    row-key="id"
    :label="t('workbench.glossary.title')"
    variant="secondary"
    table-class="whitespace-nowrap"
  >
    <template #toolbar>
      <Inline gap="sm" align="center" justify="between" class="w-full">
        <SearchInput
          v-model="filter"
          :placeholder="t('workbench.glossary.table.search')"
          class="min-w-48 flex-1 sm:max-w-xs"
        />
        <Inline v-if="editable" gap="sm" :wrap="false">
          <Button size="sm" variant="ghost" tone="neutral" @click="importOpen = true">
            <template #icon><Import /></template>
            {{ t('workbench.glossary.table.import') }}
          </Button>
          <Button size="sm" variant="soft" @click="openForm(null)">
            <template #icon><Plus /></template>
            {{ t('workbench.glossary.form.create') }}
          </Button>
        </Inline>
      </Inline>
    </template>
    <template v-if="!terms.length" #empty>
      <Empty
        size="sm"
        :title="t('workbench.glossary.table.empty')"
        :description="editable ? t('workbench.glossary.table.emptyHint') : undefined"
      />
    </template>
    <template #cell-source="{ row }">
      <Text
        v-tooltip="row.note || null"
        size="sm"
        :class="cn(row.note && 'underline decoration-dotted underline-offset-4')"
      >
        {{ row.source }}
      </Text>
    </template>
    <template #cell-kind="{ row }">
      <Tag v-if="row.forbidden" size="sm" tone="danger">
        {{ t('workbench.glossary.table.forbidden') }}
      </Tag>
      <Tag v-else-if="row.character_id" size="sm" tone="info">
        {{ t('common.kind.character') }}
      </Tag>
      <Tag v-else size="sm" tone="neutral">{{ t('workbench.glossary.table.general') }}</Tag>
    </template>
    <template #cell-creator="{ row }">
      <UserName :user="row.creator" :handle="false" class="text-sm" />
    </template>
    <template #cell-actions="{ row }">
      <Inline v-if="editable" gap="none" justify="end" :wrap="false">
        <IconButton
          :label="t('workbench.glossary.form.edit')"
          variant="ghost"
          size="sm"
          @click="openForm(row)"
        >
          <Pencil />
        </IconButton>
        <IconButton
          :label="t('workbench.glossary.table.remove')"
          variant="ghost"
          tone="danger"
          size="sm"
          @click="confirmRemove(row)"
        >
          <Trash2 />
        </IconButton>
      </Inline>
    </template>
  </DataTable>

  <WorkbenchGlossaryFormDialog
    v-model:visible="formOpen"
    :project-id="projectId"
    :term="editing"
    @saved="emit('changed')"
  />
  <WorkbenchGlossaryImportDialog
    v-model:open="importOpen"
    :project-id="projectId"
    @imported="emit('changed')"
  />
</template>

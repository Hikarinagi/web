<script setup lang="ts">
  import { Inline, Progress, Text, type DataTableColumn } from '@hina-ui/vue'
  import { timeFormat } from '#imports'
  import type { Component } from 'vue'
  import { langLabel } from '~/features/galgame/labels'
  import { PROJECT_MODE_LABEL } from '~/features/workbench/labels'
  import { volumeHead } from '~/features/workbench/volume'
  import type {
    BackendNovelProjectList,
    BackendNovelProjectListItem,
  } from '~/features/workbench/workbench'

  const props = defineProps<{
    list?: BackendNovelProjectList | null
    loading: boolean
    title: string
    icon?: Component
    emptyText: string
    purpose: 'mine' | 'review'
  }>()
  const page = defineModel<number>('page', { required: true })
  const { t } = useLocaleText()

  type Row = BackendNovelProjectListItem

  const kindLabel = (row: Row) =>
    row.mode === 'TRANSLATION'
      ? t('workbench.projectMode.withLangs', {
          mode: t(PROJECT_MODE_LABEL.TRANSLATION!),
          source: langLabel(row.source_lang),
          target: langLabel(row.target_lang),
        })
      : t('workbench.projectMode.withSource', {
          mode: t(PROJECT_MODE_LABEL.ENTRY!),
          source: langLabel(row.source_lang),
        })
  const percent = (row: Row) =>
    row.progress.segments ? Math.floor((row.progress.done * 100) / row.progress.segments) : 0

  const columns = computed<DataTableColumn<Row>[]>(() => [
    { key: 'volume', label: t('common.works') },
    {
      key: 'mode',
      label: t('common.type'),
      accessor: kindLabel,
      cellClass: 'text-muted',
    },
    ...(props.purpose === 'mine'
      ? [
          { key: 'progress', label: t('workbench.project.table.progress') },
          { key: 'status', label: t('common.status') },
        ]
      : [{ key: 'owner', label: t('workbench.role.OWNER') }]),
    {
      key: 'last_activity_at',
      label:
        props.purpose === 'mine' ? t('workbench.project.table.updated') : t('common.submittedAt'),
      field: 'last_activity_at',
      format: value => timeFormat(value as string),
      cellClass: 'text-muted',
    },
  ])

  function open(row: Row) {
    void navigateTo(`/create/projects/${row.id}`)
  }
</script>

<template>
  <CreatorDataTable
    v-model:page="page"
    :title="title"
    :icon="icon"
    :list="list ?? undefined"
    :columns="columns"
    :loading="loading"
    :count="list?.meta.total_items"
    :empty-text="emptyText"
    @row-click="open"
  >
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    <template v-if="$slots.filter" #filter><slot name="filter" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
    <template #cell-volume="{ row }">
      <CreatorResourceHead
        :id="row.volume.id"
        type="LIGHT_NOVEL_VOLUME"
        :resource="volumeHead(row.volume)"
        size="sm"
        class="py-2"
      />
    </template>
    <template #cell-progress="{ row }">
      <Inline v-if="row.mode === 'TRANSLATION'" gap="sm" align="center" :wrap="false">
        <Progress
          :value="row.progress.done"
          :max="Math.max(row.progress.segments, 1)"
          size="sm"
          class="w-24"
        />
        <Text size="xs" tone="muted" class="tabular-nums">{{ percent(row) }}%</Text>
      </Inline>
      <Text v-else size="sm" tone="muted">
        {{ t('workbench.novel.status.chapters', { count: row.progress.chapters }) }}
      </Text>
    </template>
    <template #cell-status="{ row }">
      <WorkbenchProjectStatusTag :status="row.status" />
    </template>
    <template #cell-owner="{ row }">
      <UserName :user="row.owner" :handle="false" class="py-2 text-sm" />
    </template>
  </CreatorDataTable>
</template>

<script setup lang="ts">
  import { Button, Inline, Progress, Tag, Text, toast, type DataTableColumn } from '@hina-ui/vue'
  import { timeFormat } from '#imports'
  import type { Component } from 'vue'
  import { langLabel } from '~/features/galgame/labels'
  import type {
    BackendMangaProjectList,
    BackendMangaProjectListItem,
  } from '~/features/workbench/manga/manga'
  import { projectEpisode, seriesHead } from '~/features/workbench/manga/series'

  const props = defineProps<{
    list?: BackendMangaProjectList | null
    loading: boolean
    title: string
    icon?: Component
    emptyText: string
    purpose: 'mine' | 'review' | 'held'
  }>()
  const page = defineModel<number>('page', { required: true })
  const emit = defineEmits<{ changed: [] }>()

  type Row = BackendMangaProjectListItem

  const { confirm } = useHikariConfirm()
  const { t } = useLocaleText()
  const busy = ref<number | null>(null)
  const correcting = ref<Row | null>(null)
  const correctOpen = ref(false)
  const rejecting = ref<Row | null>(null)
  const rejectOpen = ref(false)
  const reviewing = computed(() => props.purpose !== 'mine')

  function correct(row: Row) {
    correcting.value = row
    correctOpen.value = true
  }

  function reject(row: Row) {
    rejecting.value = row
    rejectOpen.value = true
  }

  function approve(row: Row) {
    confirm({
      title: t('workbench.manga.table.approveTitle'),
      description: t('workbench.manga.table.approveNote'),
      confirmText: t('workbench.manga.table.approve'),
      cancelText: t('common.cancel'),
      onConfirm: async () => {
        busy.value = row.id
        try {
          await hikariRequest('/api/v3/manga-projects/{project_id}/approve', {
            method: 'post',
            path: { project_id: row.id },
            body: {},
          })
          toast.success(t('workbench.manga.table.approved'))
          emit('changed')
        } finally {
          busy.value = null
        }
      },
    })
  }

  const kindLabel = (row: Row) =>
    row.mode === 'TRANSLATION'
      ? t('workbench.manga.kind.translation', {
          source: langLabel(row.source_lang),
          target: langLabel(row.target_lang),
        })
      : t('workbench.manga.kind.upload', { source: langLabel(row.source_lang) })

  const columns = computed<DataTableColumn<Row>[]>(() => [
    { key: 'series', label: t('common.works') },
    { key: 'episode', label: t('workbench.manga.table.episode') },
    ...(props.purpose === 'mine'
      ? [
          {
            key: 'chapter_name',
            label: t('common.title'),
            accessor: (row: Row) => row.chapter_name ?? '',
            cellClass: 'text-muted',
          },
        ]
      : []),
    {
      key: 'mode',
      label: t('common.type'),
      accessor: kindLabel,
      cellClass: 'text-muted',
    },
    ...(props.purpose === 'mine'
      ? [
          { key: 'progress', label: t('workbench.manga.table.progress') },
          { key: 'status', label: t('common.status') },
        ]
      : [
          {
            key: 'pages',
            label: t('common.facts.pages'),
            accessor: (row: Row) => String(row.progress.pages),
            cellClass: 'tabular-nums',
          },
          props.purpose === 'held'
            ? { key: 'held_from', label: t('workbench.manga.table.heldFrom') }
            : { key: 'check', label: t('workbench.manga.table.check') },
          { key: 'owner', label: t('workbench.manga.table.owner') },
        ]),
    {
      key: 'last_activity_at',
      label:
        props.purpose === 'review' ? t('common.submittedAt') : t('workbench.manga.table.updatedAt'),
      field: 'last_activity_at',
      format: value => timeFormat(value as string),
      cellClass: 'text-muted',
    },
    ...(reviewing.value ? [{ key: 'actions', label: '', pin: 'end' as const }] : []),
  ])

  function open(row: Row) {
    void navigateTo(`/create/manga/${row.id}`)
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
    <template #cell-series="{ row }">
      <CreatorResourceHead
        :id="row.series.id"
        type="MANGA"
        :resource="seriesHead(row.series)"
        size="sm"
        class="py-2"
      />
    </template>
    <template #cell-episode="{ row }">
      <Inline gap="xs" align="center" :wrap="false" class="py-2">
        <Text size="sm" class="tabular-nums">{{ projectEpisode(row) }}</Text>
        <Tag v-if="purpose === 'review' && row.replaces" size="sm" variant="soft" tone="info">
          {{ t('workbench.manga.table.replaces') }}
        </Tag>
      </Inline>
    </template>
    <template #cell-check="{ row }">
      <WorkbenchMangaReviewCheckState :check="row.check" class="py-2" />
    </template>
    <template #cell-progress="{ row }">
      <Inline v-if="row.mode === 'TRANSLATION'" gap="sm" align="center" :wrap="false">
        <Progress
          :value="row.progress.rendered"
          :max="Math.max(row.progress.pages, 1)"
          size="sm"
          class="w-24"
        />
        <Text size="xs" tone="muted" class="tabular-nums">
          {{
            t('workbench.manga.table.rendered', {
              done: row.progress.rendered,
              total: row.progress.pages,
            })
          }}
        </Text>
      </Inline>
      <Text v-else size="sm" tone="muted">
        {{ t('common.facts.pageCount', { count: row.progress.pages }) }}
      </Text>
    </template>
    <template #cell-status="{ row }">
      <WorkbenchProjectStatusTag :status="row.status" />
    </template>
    <template #cell-held_from="{ row }">
      <WorkbenchProjectStatusTag v-if="row.held_from" :status="row.held_from" />
    </template>
    <template #cell-owner="{ row }">
      <UserName :user="row.owner" :handle="false" class="py-2 text-sm" />
    </template>
    <template #cell-actions="{ row }">
      <Inline v-if="purpose === 'held'" justify="end" class="py-1" @click.stop>
        <Button size="sm" @click="correct(row)">{{ t('workbench.manga.table.handle') }}</Button>
      </Inline>
      <Inline v-else gap="xs" :wrap="false" justify="end" class="py-1" @click.stop>
        <Button size="sm" variant="ghost" @click="correct(row)">
          {{ t('workbench.manga.table.correct') }}
        </Button>
        <Button size="sm" variant="ghost" tone="danger" @click="reject(row)">
          {{ t('workbench.manga.table.reject') }}
        </Button>
        <Inline
          v-tooltip="row.placement_complete ? null : t('workbench.manga.table.unplaced')"
          as="span"
        >
          <Button
            size="sm"
            :disabled="!row.placement_complete"
            :loading="busy === row.id"
            @click="approve(row)"
          >
            {{ t('workbench.manga.table.approve') }}
          </Button>
        </Inline>
      </Inline>
    </template>
  </CreatorDataTable>
  <WorkbenchMangaProjectInfoDialog
    v-if="correcting"
    v-model:visible="correctOpen"
    :project="correcting"
    :purpose="purpose === 'held' ? 'resume' : 'approve'"
    @saved="emit('changed')"
  />
  <WorkbenchProjectRejectDialog
    v-if="rejecting"
    v-model:visible="rejectOpen"
    kind="manga"
    :project-id="rejecting.id"
    @rejected="emit('changed')"
  />
</template>

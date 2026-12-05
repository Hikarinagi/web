<script setup lang="ts">
  import {
    CopyButton,
    DataTable,
    Empty,
    Inline,
    NumberFormat,
    Stack,
    Tag,
    Text,
    Time,
    type DataTableColumn,
  } from '@hina-ui/vue'
  import { ExternalLink, HardDriveDownload } from '@lucide/vue'
  import {
    fileSizeLabel,
    languageLabel,
    noteText,
    sortLanguages,
  } from '~/features/galgame/download'
  import { platformLabel, sortPlatforms } from '~/features/galgame/platforms'
  import type { GalgameDownloadsPageData } from '~~/server/api/pages/galgames/[id]/downloads.get'

  type Resource = NonNullable<GalgameDownloadsPageData['downloads']>['resources'][number]
  type FileRow = Resource['files'][number] & { resource: Resource }

  defineOptions({ name: 'GalgameDownloadsGameList' })
  const props = defineProps<{ downloads: GalgameDownloadsPageData['downloads'] }>()

  const { t } = useLocaleText()
  const search = ref('')

  const rows = computed<FileRow[]>(() =>
    (props.downloads?.resources ?? []).flatMap(resource =>
      resource.files.map(file => ({ ...file, resource })),
    ),
  )
  const selects = computed(() => [
    {
      key: 'language',
      label: t('galgame.facts.language'),
      options: sortLanguages([...new Set(rows.value.flatMap(row => row.resource.language))]).map(
        code => ({ value: code, label: languageLabel(code) }),
      ),
    },
    {
      key: 'platform',
      label: t('galgame.facts.platform'),
      options: sortPlatforms([...new Set(rows.value.flatMap(row => row.resource.platform))]).map(
        code => ({ value: code, label: platformLabel(code) }),
      ),
    },
  ])

  const resourceLanguages = (resource: Resource) =>
    sortLanguages(resource.language).map(languageLabel).join(t('common.listSeparator'))
  const resourcePlatform = (resource: Resource) =>
    sortPlatforms(resource.platform).map(platformLabel).join(t('common.listSeparator'))

  const columns: DataTableColumn<FileRow>[] = [
    {
      key: 'file_name',
      label: t('galgame.downloads.table.file'),
      filter: (row, query) =>
        [
          row.file_name,
          noteText(row.resource.note?.content ?? []),
          ...row.resource.translators,
        ].some(text => text.toLowerCase().includes(query.toLowerCase())),
    },
    {
      key: 'language',
      label: t('galgame.facts.language'),
      accessor: row => resourceLanguages(row.resource),
      filterValue: (row, value) => row.resource.language.includes(String(value)),
      headerClass: 'max-md:hidden',
      cellClass: 'max-md:hidden whitespace-nowrap',
    },
    {
      key: 'platform',
      label: t('galgame.facts.platform'),
      accessor: row => resourcePlatform(row.resource),
      filterValue: (row, value) => row.resource.platform.includes(String(value)),
      headerClass: 'max-md:hidden',
      cellClass: 'max-md:hidden whitespace-nowrap',
    },
    {
      key: 'file_size',
      label: t('galgame.downloads.table.size'),
      align: 'end',
      sortable: true,
      accessor: row => Number(row.file_size),
      headerClass: 'max-md:hidden whitespace-nowrap',
      cellClass: 'max-md:hidden whitespace-nowrap tabular-nums',
    },
    {
      key: 'downloads',
      label: t('galgame.downloads.table.downloads'),
      align: 'end',
      sortable: true,
      accessor: row => row.resource.downloads,
      headerClass: 'max-md:hidden whitespace-nowrap',
      cellClass: 'max-md:hidden whitespace-nowrap tabular-nums',
    },
    {
      key: 'updated',
      label: t('galgame.downloads.table.updated'),
      sortable: true,
      accessor: row => new Date(row.resource.updated),
      headerClass: 'max-md:hidden whitespace-nowrap',
      cellClass: 'max-md:hidden whitespace-nowrap',
    },
    {
      key: 'actions',
      label: t('galgame.downloads.table.actions'),
      align: 'end',
      pin: 'end',
      filterable: false,
      headerClass: 'max-md:hidden',
      cellClass: 'max-md:hidden',
    },
  ]
</script>

<template>
  <Empty
    v-if="!downloads"
    :title="t('galgame.downloads.game.loadFailed')"
    :description="t('galgame.downloads.retryLater')"
  />

  <Empty
    v-else-if="!downloads.resources.length"
    :title="t('galgame.downloads.game.empty')"
    :description="t('galgame.downloads.game.emptyDescription')"
  >
    <template #icon><HardDriveDownload /></template>
  </Empty>

  <Stack v-else>
    <DataTable
      v-model:filter="search"
      :rows="rows"
      :columns="columns"
      row-key="id"
      :label="t('galgame.downloads.game.label')"
      :empty-text="t('galgame.downloads.game.noMatch')"
    >
      <template #toolbar="{ columnFilters, api }">
        <GalgameDownloadsFilters
          v-model:search="search"
          :placeholder="t('galgame.downloads.game.search')"
          :selects="selects"
          :column-filters="columnFilters"
          @filter="api.setFilter"
        />
      </template>

      <template #cell-file_name="{ row }">
        <Stack gap="xs" class="py-2">
          <Inline gap="xs" align="start" :wrap="false">
            <Text weight="medium" class="break-all">{{ row.file_name }}</Text>
            <CopyButton
              v-if="row.file_hash"
              :text="row.file_hash"
              :label="
                t('galgame.downloads.game.copyHash', {
                  algorithm: (row.hash_algorithm ?? 'hash').toUpperCase(),
                })
              "
              tooltip
            />
          </Inline>
          <Text v-if="row.resource.translators.length" size="sm" tone="muted">
            {{ row.resource.translators.join(t('common.listSeparator')) }}
          </Text>
          <Text
            v-if="row.resource.note"
            as="div"
            size="sm"
            tone="muted"
            class="break-all whitespace-pre-line"
          >
            <GalgameDownloadsGameNote :nodes="row.resource.note.content ?? []" />
          </Text>
          <Inline gap="sm" class="md:hidden">
            <Text size="sm" tone="muted">{{ resourceLanguages(row.resource) }}</Text>
            <Text size="sm" tone="muted">{{ resourcePlatform(row.resource) }}</Text>
            <Text size="sm" tone="muted">{{ fileSizeLabel(row.file_size) }}</Text>
          </Inline>
          <Button
            as="a"
            :href="row.resource.url"
            target="_blank"
            rel="noreferrer"
            size="sm"
            variant="soft"
            class="w-fit md:hidden"
          >
            {{ t('galgame.downloads.table.go') }}
            <template #trailing><ExternalLink /></template>
          </Button>
        </Stack>
      </template>

      <template #cell-language="{ row }">
        <Inline gap="xs" :wrap="false">
          <Tag
            v-for="code in sortLanguages(row.resource.language)"
            :key="code"
            :tone="code.startsWith('zh') ? 'accent' : 'neutral'"
          >
            {{ languageLabel(code) }}
          </Tag>
        </Inline>
      </template>

      <template #cell-platform="{ row }">{{ resourcePlatform(row.resource) }}</template>

      <template #cell-file_size="{ row }">{{ fileSizeLabel(row.file_size) }}</template>

      <template #cell-downloads="{ row }">
        <NumberFormat :value="row.resource.downloads" />
      </template>

      <template #cell-updated="{ row }">
        <Time :value="row.resource.updated" format="date" />
      </template>

      <template #cell-actions="{ row }">
        <Button
          as="a"
          :href="row.resource.url"
          target="_blank"
          rel="noreferrer"
          size="sm"
          variant="soft"
        >
          {{ t('galgame.downloads.table.go') }}
          <template #trailing><ExternalLink /></template>
        </Button>
      </template>
    </DataTable>

    <GalgameDownloadsGameSource :url="downloads.web_url" />
  </Stack>
</template>

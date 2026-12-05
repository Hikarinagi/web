<script setup lang="ts">
  import {
    Avatar,
    DataTable,
    Empty,
    Inline,
    Link,
    NumberFormat,
    Stack,
    Tag,
    Text,
    Time,
    type DataTableColumn,
  } from '@hina-ui/vue'
  import { ExternalLink } from '@lucide/vue'
  import {
    patchLanguageOptions,
    patchLanguages,
    patchPlatformOptions,
    patchPlatforms,
    patchSizeBytes,
    patchSizeLabel,
    patchTypeLabel,
    patchTypeOptions,
  } from '~/features/galgame/patch'
  import type { GalgameDownloadsPageData } from '~~/server/api/pages/galgames/[id]/downloads.get'

  type Patch = NonNullable<GalgameDownloadsPageData['patches']>['translation'][number]

  defineOptions({ name: 'GalgameDownloadsPatchList' })
  const props = defineProps<{ patches: GalgameDownloadsPageData['patches'] }>()

  const { t } = useLocaleText()
  const rows = computed(() =>
    props.patches ? [...props.patches.translation, ...props.patches.other] : [],
  )
  const translationIds = computed(
    () => new Set(props.patches?.translation.map(patch => patch.id) ?? []),
  )
  const search = ref('')
  const selects = computed(() => [
    {
      key: 'type',
      label: t('galgame.downloads.patch.type'),
      options: patchTypeOptions(rows.value.flatMap(row => row.type)),
    },
    {
      key: 'language',
      label: t('galgame.facts.language'),
      options: patchLanguageOptions(rows.value.flatMap(row => row.language)),
    },
    {
      key: 'platform',
      label: t('galgame.facts.platform'),
      options: patchPlatformOptions(rows.value.flatMap(row => row.platform)),
    },
  ])
  const typeText = (codes: string[]) => codes.map(patchTypeLabel).join(t('common.listSeparator'))

  const columns: DataTableColumn<Patch>[] = [
    {
      key: 'name',
      label: t('galgame.downloads.tabs.patch'),
      filter: (row, query) =>
        [row.name, row.publisher?.name ?? '', row.model_name, row.note].some(text =>
          text.toLowerCase().includes(query.toLowerCase()),
        ),
    },
    {
      key: 'type',
      label: t('galgame.downloads.patch.type'),
      accessor: row => typeText(row.type),
      filterValue: (row, value) => row.type.includes(String(value)),
      headerClass: 'max-md:hidden',
      cellClass: 'max-md:hidden whitespace-nowrap',
    },
    {
      key: 'language',
      label: t('galgame.facts.language'),
      accessor: row => patchLanguages(row.language),
      filterValue: (row, value) => row.language.includes(String(value)),
      headerClass: 'max-md:hidden',
      cellClass: 'max-md:hidden whitespace-nowrap',
    },
    {
      key: 'platform',
      label: t('galgame.facts.platform'),
      accessor: row => patchPlatforms(row.platform),
      filterValue: (row, value) => row.platform.includes(String(value)),
      headerClass: 'max-md:hidden',
      cellClass: 'max-md:hidden whitespace-nowrap',
    },
    {
      key: 'size',
      label: t('galgame.downloads.table.size'),
      align: 'end',
      sortable: true,
      accessor: row => patchSizeBytes(row.size),
      headerClass: 'max-md:hidden whitespace-nowrap',
      cellClass: 'max-md:hidden whitespace-nowrap tabular-nums',
    },
    {
      key: 'download_count',
      label: t('galgame.downloads.table.downloads'),
      align: 'end',
      sortable: true,
      headerClass: 'max-md:hidden whitespace-nowrap',
      cellClass: 'max-md:hidden whitespace-nowrap tabular-nums',
    },
    {
      key: 'updated_at',
      label: t('galgame.downloads.table.updated'),
      sortable: true,
      accessor: row => new Date(row.updated_at),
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
    v-if="!patches"
    :title="t('galgame.downloads.patch.loadFailed')"
    :description="t('galgame.downloads.retryLater')"
  />

  <Empty
    v-else-if="!rows.length"
    :title="t('galgame.downloads.patch.empty')"
    :description="t('galgame.downloads.patch.emptyDescription')"
  />

  <Stack v-else>
    <DataTable
      v-model:filter="search"
      :rows="rows"
      :columns="columns"
      row-key="id"
      :label="t('galgame.downloads.tabs.patch')"
      :empty-text="t('galgame.downloads.patch.noMatch')"
    >
      <template #toolbar="{ columnFilters, api }">
        <GalgameDownloadsFilters
          v-model:search="search"
          :placeholder="t('galgame.downloads.patch.search')"
          :selects="selects"
          :column-filters="columnFilters"
          @filter="api.setFilter"
        />
      </template>

      <template #cell-name="{ row }">
        <Stack gap="xs" class="py-2">
          <Text weight="medium">{{ row.name || patchTypeLabel(row.type[0] ?? 'other') }}</Text>
          <Inline gap="sm" :wrap="false" class="min-w-0">
            <Text
              v-for="(part, index) in [row.publisher?.name, row.model_name, row.note].filter(
                Boolean,
              )"
              :key="index"
              size="sm"
              tone="muted"
              truncate
            >
              {{ part }}
            </Text>
          </Inline>
          <Inline gap="sm" class="md:hidden">
            <Text size="sm" tone="muted">{{ typeText(row.type) }}</Text>
            <Text size="sm" tone="muted">{{ patchLanguages(row.language) }}</Text>
            <Text size="sm" tone="muted">{{ patchPlatforms(row.platform) }}</Text>
            <Text size="sm" tone="muted">{{ patchSizeLabel(row.size) }}</Text>
          </Inline>
          <Button
            as="a"
            :href="row.web_url"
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

      <template #cell-type="{ row }">
        <Tag
          v-for="code in row.type"
          :key="code"
          :tone="translationIds.has(row.id) ? 'accent' : 'neutral'"
        >
          {{ patchTypeLabel(code) }}
        </Tag>
      </template>

      <template #cell-language="{ row }">{{ patchLanguages(row.language) }}</template>

      <template #cell-platform="{ row }">{{ patchPlatforms(row.platform) }}</template>

      <template #cell-size="{ row }">{{ patchSizeLabel(row.size) }}</template>

      <template #cell-download_count="{ row }">
        <NumberFormat :value="row.download_count" />
      </template>

      <template #cell-updated_at="{ row }">
        <Time :value="row.updated_at" format="date" />
      </template>

      <template #cell-actions="{ row }">
        <Button
          as="a"
          :href="row.web_url"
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

    <Inline gap="sm">
      <Text as="span" size="sm" tone="muted">{{ t('galgame.downloads.source') }}</Text>
      <Inline
        :as="Link"
        :href="patches.web_url ?? undefined"
        target="_blank"
        rel="noreferrer"
        tone="neutral"
        gap="sm"
      >
        <Avatar src="/brand/kungal.webp" :name="t('galgame.downloads.patch.kungal')" size="sm" />
        <Text as="span" size="sm" weight="semibold">{{ t('galgame.downloads.patch.kungal') }}</Text>
        <Tag pill class="bg-kungal/20 text-kungal-text">{{
          t('galgame.downloads.tabs.patch')
        }}</Tag>
      </Inline>
    </Inline>
  </Stack>
</template>

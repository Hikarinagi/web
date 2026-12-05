<script setup lang="ts">
  import { Button, DateRangePicker, Inline, SearchInput, Select, Stack } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { FileText, ImagePlus, SquarePen } from '@lucide/vue'
  import { MANAGED_STATUS_FILTERS, type ManagedContentPage } from '~/features/space/space'
  import { useManagedContent } from '~/features/space/useManagedContent'

  defineOptions({ name: 'SpaceTabsContentManage' })

  const props = defineProps<{ managed: ManagedContentPage; type: 'post' | 'article' }>()
  const { t } = useLocaleText()
  const statusOptions = MANAGED_STATUS_FILTERS.map(f => ({ value: f.key, label: t(f.label) }))
  const {
    list,
    status,
    search,
    updatedRange,
    hasFilters,
    pending,
    create,
    edit,
    remove,
    reset,
    loadPage,
  } = useManagedContent(props.managed, props.type)

  function selectStatus(value: string | number | null | undefined) {
    const next = MANAGED_STATUS_FILTERS.find(f => f.key === value)?.key
    if (next) status.value = next
  }
</script>

<template>
  <Stack gap="md" class="pt-2">
    <Inline gap="sm" justify="between" class="sm:flex-nowrap">
      <Inline gap="sm" class="min-w-0 sm:flex-1 sm:flex-nowrap">
        <Select
          :model-value="status"
          :options="statusOptions"
          size="sm"
          :aria-label="t('space.manage.statusFilter')"
          class="min-w-0 sm:w-36 sm:shrink-0"
          @update:model-value="selectStatus"
        />
        <DateRangePicker
          v-model="updatedRange"
          :placeholder="t('space.manage.updatedAt')"
          size="sm"
          class="min-w-0 sm:w-56 sm:shrink-0"
          :aria-label="t('space.manage.updatedAt')"
        />
        <SearchInput
          v-model="search"
          :placeholder="t('space.manage.search')"
          size="sm"
          class="w-full sm:min-w-64 sm:flex-1"
          :aria-label="t('space.manage.search')"
        />
      </Inline>
      <Inline gap="sm" :wrap="false" class="shrink-0">
        <Button variant="ghost" tone="neutral" size="sm" :disabled="!hasFilters" @click="reset">
          {{ t('common.clearAll') }}
        </Button>
        <Button v-if="type === 'article'" :as="NuxtLink" to="/articles/new" size="sm">
          <template #icon><SquarePen /></template>
          {{ t('common.writeArticle') }}
        </Button>
        <Button v-else size="sm" @click="create">
          <template #icon><ImagePlus /></template>
          {{ t('space.manage.createPost') }}
        </Button>
      </Inline>
    </Inline>

    <Stack gap="none" class="relative">
      <Stack v-if="list.items.length" gap="none">
        <SpaceTabsContentManageRow
          v-for="item in list.items"
          :key="item.id"
          :item="item"
          @edit="edit"
          @remove="remove"
        />
      </Stack>
      <SpaceEmptyState
        v-else
        :icon="FileText"
        :text="type === 'post' ? t('space.manage.empty.post') : t('space.manage.empty.article')"
      />
      <LoadingOverlay :visible="pending" />
    </Stack>

    <Paginator
      v-if="list.meta.total_items > list.meta.page_size"
      :meta="list.meta"
      :loading="pending"
      route="replace"
      @change="loadPage"
    />
  </Stack>
</template>

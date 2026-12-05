<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import {
    LIGHT_NOVEL_STATUS_FILTERS,
    type LightNovelBrowseState,
  } from '~/features/light-novel/explore'
  import { publicationStatusLabel } from '~/features/entry/status'

  defineOptions({ name: 'LightNovelBrowseMore' })
  defineProps<{ state: LightNovelBrowseState }>()
  const emit = defineEmits<{ update: [next: Partial<LightNovelBrowseState>] }>()

  const { t } = useLocaleText()
  const statusOptions = LIGHT_NOVEL_STATUS_FILTERS.map(value => ({
    value,
    label: publicationStatusLabel(value) ?? value,
  }))

  const loadBunko = (search: string) =>
    hikariRequest('/api/v3/light-novels/bunko', { query: { search: search || undefined } })
</script>

<template>
  <Stack gap="lg">
    <Stack gap="sm">
      <Text size="sm" weight="medium">{{ t('lightNovel.browse.status') }}</Text>
      <BrowseChoices
        single
        :model-value="state.publication_status ? [state.publication_status] : []"
        :options="statusOptions"
        @update:model-value="
          values =>
            emit('update', {
              publication_status: values[0] as LightNovelBrowseState['publication_status'],
            })
        "
      />
    </Stack>
    <Stack gap="sm">
      <Text size="sm" weight="medium">{{ t('common.facts.label') }}</Text>
      <BrowseNamePicker
        single
        kind="bunko"
        :placeholder="t('lightNovel.browse.bunkoPlaceholder')"
        :load="loadBunko"
        :model-value="state.bunko_id ? [state.bunko_id] : []"
        @update:model-value="ids => emit('update', { bunko_id: ids[0] })"
      />
    </Stack>
  </Stack>
</template>

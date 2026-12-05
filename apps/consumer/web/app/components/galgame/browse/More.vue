<script setup lang="ts">
  import { Select, Stack, Switch, Text } from '@hina-ui/vue'
  import { ORIGIN_LANGUAGE_CODES } from '@hikarinagi/shared'
  import { fetchEntitySearch } from '~/features/creator/composables/useEntitySearch'
  import type { GalgameBrowseState } from '~/features/galgame/explore'

  defineOptions({ name: 'GalgameBrowseMore' })
  defineProps<{ state: GalgameBrowseState }>()
  const emit = defineEmits<{ update: [next: Partial<GalgameBrowseState>] }>()

  const { t } = useLocaleText()
  const languages = codeOptions('language', ORIGIN_LANGUAGE_CODES)
  const roles = [
    { value: '', label: t('galgame.browse.allRoles') },
    ...codeOptions('galgameStaffRole'),
  ]
  const loadProducers = (search: string) =>
    fetchEntitySearch('producer', search, 24, {
      scope: 'public',
      producerTypes: ['COMPANY', 'DOUJIN'],
    })
  const loadPeople = (search: string) =>
    fetchEntitySearch('person', search, 24, { scope: 'public' })
</script>

<template>
  <Stack gap="lg">
    <Stack gap="sm">
      <Text size="sm" weight="medium">{{ t('galgame.facts.platform') }}</Text>
      <GalgameBrowsePlatforms
        :model-value="state.platforms"
        @update:model-value="platforms => emit('update', { platforms })"
      />
    </Stack>
    <Stack gap="sm">
      <Text size="sm" weight="medium">{{ t('galgame.facts.language') }}</Text>
      <BrowseChoices
        :model-value="state.origin_lang"
        :options="languages"
        @update:model-value="origin_lang => emit('update', { origin_lang })"
      />
    </Stack>
    <Stack gap="sm">
      <Text size="sm" weight="medium">{{ t('galgame.browse.brand') }}</Text>
      <BrowseNamePicker
        kind="producer"
        :placeholder="t('galgame.browse.brandName')"
        :load="loadProducers"
        :model-value="state.producer_ids"
        @update:model-value="producer_ids => emit('update', { producer_ids })"
      />
    </Stack>
    <Stack gap="sm">
      <Text size="sm" weight="medium">{{ t('galgame.browse.staff') }}</Text>
      <BrowseNamePicker
        kind="staff"
        :placeholder="t('galgame.browse.staffName')"
        :load="loadPeople"
        :model-value="state.staff_person_ids"
        @update:model-value="staff_person_ids => emit('update', { staff_person_ids })"
      />
      <Select
        v-if="state.staff_person_ids.length"
        :model-value="state.staff_role ?? ''"
        :options="roles"
        :aria-label="t('galgame.browse.role')"
        @update:model-value="
          value =>
            emit('update', { staff_role: (value || undefined) as GalgameBrowseState['staff_role'] })
        "
      />
    </Stack>
    <Switch
      :model-value="state.include_dev"
      @update:model-value="include_dev => emit('update', { include_dev })"
    >
      {{ t('galgame.browse.includeDev') }}
    </Switch>
  </Stack>
</template>

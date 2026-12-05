<script setup lang="ts">
  import { MultiSelect } from '@hina-ui/vue'
  import { PLATFORM_GROUPS, platformLabel } from '~/features/galgame/platforms'

  defineOptions({ name: 'GalgameBrowsePlatforms' })
  const model = defineModel<string[]>({ default: () => [] })

  const { t } = useLocaleText()
  const platformGroups = PLATFORM_GROUPS.map(group => ({
    label: t(group.label),
    options: group.codes.map(code => ({ value: code, label: platformLabel(code) })),
  }))
</script>

<template>
  <MultiSelect
    :model-value="model"
    :options="platformGroups"
    :placeholder="t('galgame.facts.platform')"
    :aria-label="t('galgame.facts.platform')"
    @update:model-value="value => (model = value.map(String))"
  />
</template>

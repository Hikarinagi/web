<script setup lang="ts">
  import { FormField, Select } from '@hina-ui/vue'
  import type { BackendAiModel } from '~/features/workbench/workbench'

  const props = defineProps<{
    label: string
    models: BackendAiModel[]
    unit: 'kchar' | 'page'
  }>()
  const model = defineModel<string | null>({ required: true })
  const { t } = useLocaleText()

  const options = computed(() =>
    props.models.map(item => ({
      value: item.key,
      label: item.name,
      description:
        props.unit === 'kchar'
          ? t('workbench.ai.perKchar', { credits: item.credits_per_kchar })
          : t('workbench.ai.perPage', { credits: item.credits_per_page }),
    })),
  )
  const description = computed(
    () => props.models.find(item => item.key === model.value)?.description ?? undefined,
  )
</script>

<template>
  <FormField :label="label" :description="description" description-placement="control">
    <Select
      :model-value="model"
      :options="options"
      @update:model-value="value => (model = typeof value === 'string' ? value : null)"
    />
  </FormField>
</template>

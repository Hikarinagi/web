<script setup lang="ts" generic="T extends string">
  import { FormField, SegmentedControl, type SelectOption } from '@hina-ui/vue'

  defineOptions({ name: 'WorkRateStatusPills' })
  defineProps<{ options: SelectOption[] }>()

  const model = defineModel<T>({ required: true })
  const { t } = useLocaleText()
</script>

<template>
  <FormField name="status" :label="t('work.rate.status')" required>
    <SegmentedControl
      :model-value="model"
      :options="options"
      block
      @update:model-value="value => (model = value as T)"
    />
  </FormField>
</template>

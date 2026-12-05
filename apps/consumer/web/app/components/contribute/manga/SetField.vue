<script setup lang="ts">
  import { FormField, Select } from '@hina-ui/vue'
  import { volumeSetName } from '@hikarinagi/shared'
  import type { MangaTargetSet } from '~/features/contribute/manga-target'

  const props = defineProps<{ sets: MangaTargetSet[] }>()
  const setId = defineModel<number | null>({ required: true })
  const { t } = useLocaleText()

  const options = computed(() =>
    props.sets.map(set => ({
      value: set.id,
      label: volumeSetName(set),
      description: t('common.volume.count', { count: set.volume_count }),
    })),
  )
</script>

<template>
  <FormField v-if="sets.length > 1" name="set_entry_id" :label="t('contribute.manga.set')" required>
    <Select v-model="setId" :options="options" />
  </FormField>
</template>

<script setup lang="ts">
  import { SegmentedControl } from '@hina-ui/vue'

  const kind = defineModel<'novel' | 'manga' | 'epub'>({ required: true })
  const { t } = useLocaleText()

  const KIND_OPTIONS = [
    { value: 'novel', label: t('common.novel') },
    { value: 'manga', label: t('common.kind.manga') },
    { value: 'epub', label: t('creator.submission.epub') },
  ]
</script>

<template>
  <SegmentedControl
    v-model="kind"
    :options="KIND_OPTIONS"
    size="sm"
    :aria-label="t('common.contribution.kind')"
  />
</template>

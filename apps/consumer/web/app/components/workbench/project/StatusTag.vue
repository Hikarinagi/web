<script setup lang="ts">
  import { Tag } from '@hina-ui/vue'
  import { PROJECT_STATUS_META } from '~/features/workbench/labels'

  const props = defineProps<{ status: string }>()
  const { t } = useLocaleText()

  const meta = computed(() => {
    const known = PROJECT_STATUS_META[props.status]
    return known
      ? { label: t(known.label), tone: known.tone }
      : { label: props.status, tone: 'neutral' as const }
  })
</script>

<template>
  <Tag size="sm" :tone="meta.tone">{{ meta.label }}</Tag>
</template>

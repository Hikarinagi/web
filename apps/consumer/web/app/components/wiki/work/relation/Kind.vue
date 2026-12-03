<script setup lang="ts">
  import { IconButton, Inline, Select, Text } from '@hina-ui/vue'
  import { ArrowLeftRight } from '@lucide/vue'
  import type { RelationRow } from '~/features/wiki/editor/relations'
  import { relationLead } from '~/features/wiki/values'

  defineOptions({ name: 'WikiWorkRelationKind' })

  const props = defineProps<{
    row: RelationRow
    options: { value: string; label: string }[]
    flippable?: boolean
  }>()
  const emit = defineEmits<{ kind: [code: string]; flip: [] }>()
  const { t } = useLocaleText()
  const lead = computed(() => relationLead(props.row.code, props.row.side))
</script>

<template>
  <Inline gap="sm" align="center" :wrap="false">
    <Text size="sm" class="w-20 shrink-0">{{ lead }}</Text>
    <Select
      :model-value="row.code"
      :options="options"
      :aria-label="t('wiki.relation.kind')"
      class="w-28"
      @update:model-value="value => value && emit('kind', String(value))"
    />
    <IconButton
      v-if="flippable"
      :label="t('wiki.relation.flip')"
      variant="ghost"
      tone="neutral"
      size="sm"
      :disabled="row.code === 'SAME_SERIES'"
      @click="emit('flip')"
    >
      <ArrowLeftRight />
    </IconButton>
  </Inline>
</template>

<script setup lang="ts">
  import { Inline, Stack, Text } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { useSortableList } from '~/features/wiki/composables/useSortableList'
  import type { ValueDraft } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiWorkCastGroup' })

  const props = defineProps<{
    title: string
    ids: number[]
    sortable: boolean
    game: boolean
    flashing: Set<number>
    twinsOf: (id: number) => number[]
    imageOf: (id: number) => ValueDraft['media']
  }>()
  const emit = defineEmits<{ reorder: [ids: number[]] }>()
  const body = useTemplateRef<ComponentPublicInstance>('body')
  const { step } = useSortableList(body, {
    attribute: 'data-cast',
    enabled: () => props.sortable,
    ids: () => props.ids,
    arrange: ids => emit('reorder', ids),
  })
</script>

<template>
  <Stack gap="none">
    <Inline gap="xs" align="center" class="px-2 pt-3 pb-1">
      <Text size="xs" weight="semibold" tone="muted">{{ title }}</Text>
      <Text size="xs" tone="faint" class="tabular-nums">{{ ids.length }}</Text>
    </Inline>
    <Stack ref="body" gap="xs">
      <WikiWorkCastRow
        v-for="(id, index) in ids"
        :key="id"
        :appearance="id"
        :twins="twinsOf(id)"
        :position="index + 1"
        :sortable="sortable"
        :game="game"
        :flash="flashing.has(id)"
        :fallback="imageOf(id)"
        @step="delta => step(id, delta)"
      />
    </Stack>
  </Stack>
</template>

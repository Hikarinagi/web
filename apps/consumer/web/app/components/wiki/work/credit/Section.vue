<script setup lang="ts">
  import { Button, Center, Inline, Stack, Text } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useSortableList } from '~/features/wiki/composables/useSortableList'
  import type { PropertyDefinition } from '~/features/wiki/editor/draft'
  import type { WorkingValue } from '~/features/wiki/editor/working'

  defineOptions({ name: 'WikiWorkCreditSection' })

  const props = defineProps<{
    entry: number
    definition: PropertyDefinition
    label: string
    items: WorkingValue[]
    repeated: Set<number>
    addable: boolean
  }>()
  const emit = defineEmits<{ add: [] }>()
  const editor = inject(ENTRY_EDITOR)!
  const { t } = useLocaleText()
  const body = useTemplateRef<ComponentPublicInstance>('body')
  const count = computed(
    () => props.items.filter(item => item.state !== 'removed' && item.state !== 'moved_out').length,
  )
  const { step } = useSortableList(body, {
    attribute: 'data-credit',
    enabled: true,
    ids: () => props.items.map(item => item.id),
    arrange: ids => editor.arrange(props.entry, props.definition.property, ids),
  })
</script>

<template>
  <Stack gap="xs" class="min-w-0">
    <Inline gap="xs" align="center">
      <Text size="xs" weight="semibold" tone="muted">{{ label }}</Text>
      <Text size="xs" tone="faint" class="tabular-nums">{{ count }}</Text>
    </Inline>
    <Stack ref="body" gap="sm">
      <Inline
        v-for="item in items"
        :key="item.id"
        :data-credit="item.id"
        gap="md"
        align="start"
        :wrap="false"
        class="min-w-0"
      >
        <Center class="h-9 shrink-0">
          <WikiFieldGrip :disabled="item.id < 0" @step="delta => step(item.id, delta)" />
        </Center>
        <WikiFieldValue
          :item="item"
          :entry="entry"
          :definition="definition"
          :label="label"
          :repeated="repeated.has(item.id)"
          grouped
          class="min-w-0 flex-1"
        />
      </Inline>
    </Stack>
    <Button v-if="addable" variant="link" size="sm" class="self-start" @click="emit('add')">
      <template #icon><Plus /></template>
      {{ t('wiki.credit.add', { role: label }) }}
    </Button>
  </Stack>
</template>

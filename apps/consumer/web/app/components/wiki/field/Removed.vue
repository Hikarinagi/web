<script setup lang="ts">
  import { AspectRatio, Button, IconButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { Undo2 } from '@lucide/vue'
  import type { EditableEntry, PropertyDefinition } from '~/features/wiki/editor/draft'
  import type { WorkingValue } from '~/features/wiki/editor/working'
  import { valueText } from '~/features/wiki/value-text'

  defineOptions({ name: 'WikiFieldRemoved' })

  defineProps<{
    item: WorkingValue
    definition: PropertyDefinition
    type: EditableEntry['type'] | null
    label: string
    moved: string | null
    card?: boolean
    ratio?: number
    contain?: boolean
  }>()
  const emit = defineEmits<{ restore: [] }>()
  const { t } = useLocaleText()
</script>

<template>
  <Stack v-if="item.value.media" gap="sm">
    <AspectRatio
      :ratio="card ? (ratio ?? 3 / 4) : 1"
      :class="card ? 'overflow-hidden rounded-sm bg-inset' : 'w-24 overflow-hidden rounded-md'"
    >
      <HikariImage
        :src="item.value.media"
        :alt="label"
        preset="small"
        preview
        :spoiler="false"
        class="size-full opacity-40"
        :image-class="contain ? 'size-full object-contain p-2' : 'size-full object-cover'"
      />
    </AspectRatio>
    <Inline gap="sm" align="center" justify="between" :wrap="false" class="min-h-9">
      <Text size="sm" tone="danger" truncate>
        {{ moved ? t('wiki.field.movedTo', { name: moved }) : t('wiki.field.state.removed') }}
      </Text>
      <Button variant="link" size="sm" class="shrink-0" @click="emit('restore')">
        {{ t('common.restore') }}
      </Button>
    </Inline>
  </Stack>
  <Inline v-else gap="sm" align="center" :wrap="false" class="min-h-9">
    <Text size="sm" tone="muted" class="min-w-0 flex-1 truncate line-through">
      {{
        valueText({ ...item.value, property: definition.property }, type) || t('wiki.field.blank')
      }}
    </Text>
    <Text v-if="moved" size="xs" tone="muted" class="shrink-0">
      {{ t('wiki.field.movedTo', { name: moved }) }}
    </Text>
    <IconButton
      :label="t('common.restore')"
      variant="ghost"
      tone="neutral"
      size="sm"
      @click="emit('restore')"
    >
      <Undo2 />
    </IconButton>
  </Inline>
</template>

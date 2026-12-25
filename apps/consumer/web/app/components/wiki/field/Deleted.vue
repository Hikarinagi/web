<script setup lang="ts">
  import { Button, Inline, Stack, Text } from '@hina-ui/vue'
  import { ChevronDown, ChevronRight } from '@lucide/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EntryStatement, PropertyDefinition } from '~/features/wiki/editor/draft'
  import { qualifierText, reasonLabel, valueText } from '~/features/wiki/value-text'

  defineOptions({ name: 'WikiFieldDeleted' })

  const props = defineProps<{
    items: EntryStatement[]
    definition: PropertyDefinition
    entry: number
  }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const nav = usePageNav()
  const key = computed(() => `${props.entry}|${props.definition.property}`)
  const open = computed(() => route.query.gone === key.value)
  const { t } = useLocaleText()

  function toggle() {
    void nav.query({ gone: open.value ? null : key.value }, 'replace')
  }

  const describe = (statement: EntryStatement) => {
    const qualifier = qualifierText(statement)
    const text = valueText(statement, editor.typeOf(props.entry))
    return qualifier ? t('wiki.field.qualified', { text, qualifier }) : text
  }
</script>

<template>
  <Stack gap="xs">
    <Button variant="link" tone="neutral" size="sm" class="self-start" @click="toggle">
      <template #icon><ChevronDown v-if="open" /><ChevronRight v-else /></template>
      {{ t('wiki.field.deletedCount', { count: items.length }) }}
    </Button>
    <Stack v-if="open" gap="xs" class="border-l-2 border-line pl-3">
      <Inline
        v-for="item in items"
        :key="item.id"
        gap="sm"
        :align="item.media ? 'center' : 'baseline'"
        :wrap="false"
      >
        <HikariImage
          v-if="item.media"
          :src="item.media"
          :alt="definition.label"
          preset="small"
          preview
          :spoiler="false"
          class="size-16 shrink-0 overflow-hidden rounded-sm opacity-60"
          image-class="size-full object-cover"
        />
        <Text v-else as="span" size="sm" tone="muted" class="min-w-0 line-through" truncate>
          {{ describe(item) || t('wiki.field.blank') }}
        </Text>
        <Text v-if="item.deprecation_reason" as="span" size="xs" tone="faint" class="shrink-0">
          {{ reasonLabel(item.deprecation_reason) }}
        </Text>
        <Button variant="link" size="sm" class="shrink-0" @click="editor.restore(item.id)">
          {{ t('common.restore') }}
        </Button>
      </Inline>
    </Stack>
  </Stack>
</template>

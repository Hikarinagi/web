<script setup lang="ts">
  import { Button, Heading, Inline, Stack } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EditableEntry } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiNewRelease' })

  const props = defineProps<{ entry: Pick<EditableEntry, 'id' | 'type'> }>()
  const editor = inject(ENTRY_EDITOR)!
  const { t } = useLocaleText()
  const definition = computed(() => editor.definitions.value.get(props.entry.type))
</script>

<template>
  <Stack v-if="definition" gap="lg">
    <Inline gap="md" align="center" justify="between">
      <Heading :level="2" size="sm">{{ t('wiki.release.create') }}</Heading>
      <Button variant="outline" tone="neutral" size="sm" @click="editor.uncreate(entry.id)">
        {{ t('wiki.release.discard') }}
      </Button>
    </Inline>
    <WikiEditorForm :entry="entry" :definition="definition" />
  </Stack>
</template>

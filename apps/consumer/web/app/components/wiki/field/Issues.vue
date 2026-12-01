<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { EntryStatement } from '~/features/wiki/editor/draft'
  import { refusalText } from '~/features/wiki/editor/issues'

  defineOptions({ name: 'WikiFieldIssues' })

  const props = defineProps<{
    entry: number
    property?: EntryStatement['property']
    value?: number
  }>()
  const editor = inject(ENTRY_EDITOR)!
  const texts = computed(() => [
    ...new Set(
      editor.issues.value
        .filter(issue =>
          props.value !== undefined
            ? issue.value === props.value
            : issue.entry === props.entry &&
              (props.property === undefined ||
                (issue.property === props.property && issue.value === null)),
        )
        .map(issue => refusalText(issue.reason)),
    ),
  ])
</script>

<template>
  <Stack v-if="texts.length" gap="none">
    <Text v-for="text in texts" :key="text" size="xs" tone="danger">{{ text }}</Text>
  </Stack>
</template>

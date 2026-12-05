<script setup lang="ts">
  import { Button, Inline, Stack, Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import type { PropertyDefinition } from '~/features/wiki/editor/draft'
  import type { WorkingProperty } from '~/features/wiki/editor/working'
  import { spoilerLabel } from '~/features/wiki/spoiler'
  import { valueText } from '~/features/wiki/value-text'
  import { LONG_PROPERTIES } from '~/features/wiki/values'

  defineOptions({ name: 'WikiFieldBefore' })

  const props = defineProps<{ view: WorkingProperty; definition: PropertyDefinition }>()
  const editor = inject(ENTRY_EDITOR)!
  const compare = ref(false)
  const { t } = useLocaleText()
  const long = computed(() => LONG_PROPERTIES.includes(props.definition.property))
  const original = computed(() =>
    props.view.values
      .filter(item => item.state !== 'added' && item.state !== 'moved_in')
      .map(item => item.before ?? item.value),
  )
  const current = computed(
    () =>
      props.view.values.find(item => item.state !== 'removed' && item.state !== 'moved_out')?.value,
  )
  const before = computed(
    () =>
      original.value
        .map(value => {
          const text = valueText({ ...value, property: props.definition.property })
          const mark =
            current.value && current.value.spoiler !== value.spoiler
              ? spoilerLabel(value.spoiler)
              : null
          return text && mark ? t('wiki.field.qualified', { text, qualifier: mark }) : text
        })
        .filter(Boolean)
        .join(t('common.listSeparator')) || t('common.none'),
  )
  const after = computed(() => current.value?.text ?? '')

  function revert() {
    for (const item of props.view.values) if (item.state !== 'same') editor.revert(item.id)
  }
</script>

<template>
  <Stack gap="xs">
    <Inline gap="sm" align="baseline" :wrap="false" class="min-w-0">
      <Text v-if="!long" size="xs" tone="muted" truncate>
        <LocaleMessage keypath="wiki.field.before">
          <template #value>
            <Text as="span" size="xs" class="line-through">{{ before }}</Text>
          </template>
        </LocaleMessage>
      </Text>
      <Button v-else variant="link" size="sm" @click="compare = !compare">
        {{ compare ? t('wiki.field.collapseCompare') : t('wiki.field.compare') }}
      </Button>
      <Button variant="link" size="sm" class="shrink-0" @click="revert">
        {{ t('wiki.relation.undo') }}
      </Button>
    </Inline>
    <WikiDiffLines v-if="long && compare" :before="original[0]?.text ?? ''" :after="after" />
  </Stack>
</template>

<script setup lang="ts">
  import { Button, Inline, Stack, Text } from '@hina-ui/vue'
  import type { EditableEntry, ValueDraft } from '~/features/wiki/editor/draft'
  import type { WorkingValue } from '~/features/wiki/editor/working'
  import { spoilerLabel } from '~/features/wiki/spoiler'
  import { qualifierText, valueText } from '~/features/wiki/value-text'
  import type { MessageKey } from '~~/i18n/keys'

  defineOptions({ name: 'WikiFieldChange' })

  const props = defineProps<{
    item: WorkingValue
    type: EditableEntry['type'] | null
    long: boolean
    image: boolean
  }>()
  const emit = defineEmits<{ revert: [] }>()

  const compare = ref(false)
  const { t } = useLocaleText()
  const relevelled = computed(() => {
    const before = props.item.before
    return props.item.state === 'changed' && before && before.spoiler !== props.item.value.spoiler
      ? t('wiki.spoiler.changed', { level: spoilerLabel(before.spoiler) })
      : null
  })
  const describe = (value: ValueDraft) => {
    const qualifier = qualifierText(value)
    const text = valueText({ ...value, property: props.item.property }, props.type)
    return qualifier ? t('wiki.field.qualified', { text, qualifier }) : text
  }
  const STATES: Partial<Record<WorkingValue['state'], MessageKey>> = {
    added: 'wiki.field.state.added',
    removed: 'wiki.field.state.removed',
    restored: 'wiki.field.state.restored',
    moved_out: 'wiki.field.state.moved_out',
    moved_in: 'wiki.field.state.moved_in',
  }
  const stateText = computed(() => {
    const key = STATES[props.item.state]
    return key ? t(key) : null
  })
</script>

<template>
  <Stack v-if="item.state !== 'same'" gap="xs">
    <Inline gap="sm" align="center">
      <Text v-if="item.state === 'changed' && !long && !image" as="span" size="xs" tone="muted">
        {{
          t('wiki.field.before', {
            value: item.before
              ? describe(item.before) || t('wiki.field.blank')
              : t('wiki.field.blank'),
          })
        }}
      </Text>
      <Text v-else-if="relevelled" as="span" size="xs" tone="muted">{{ relevelled }}</Text>
      <Text v-else-if="stateText" as="span" size="xs" tone="muted">
        {{ stateText }}
      </Text>
      <Button
        v-if="item.state === 'changed' && long && item.before?.text !== item.value.text"
        variant="link"
        size="sm"
        @click="compare = !compare"
      >
        {{ compare ? t('wiki.field.collapseCompare') : t('wiki.field.compare') }}
      </Button>
      <Button variant="link" size="sm" @click="emit('revert')">{{
        t('wiki.relation.undo')
      }}</Button>
    </Inline>
    <WikiDiffImages
      v-if="item.state === 'changed' && image && item.before?.media?.id !== item.value.media?.id"
      :before="item.before?.media ?? null"
      :after="item.value.media"
    />
    <WikiDiffLines
      v-if="compare && item.before"
      :before="item.before.text ?? ''"
      :after="item.value.text ?? ''"
    />
  </Stack>
</template>

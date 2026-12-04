<script setup lang="ts">
  import { Heading, List, ListItem, Stack, Text } from '@hina-ui/vue'
  import type { EditPreview } from '~/features/wiki/editor/draft'
  import { effectsOf } from '~/features/wiki/editor/effects'
  import { reasonLabel, valueText } from '~/features/wiki/value-text'

  defineOptions({ name: 'WikiSaveEffects' })

  const props = withDefaults(defineProps<{ preview: EditPreview; conflicts?: boolean }>(), {
    conflicts: true,
  })
  const { t } = useLocaleText()
  const { definitions } = useWikiDefinitions()
  const effects = computed(() => effectsOf(props.preview))
  const labelOf = (label: string | null) => label || t('wiki.check.untitled')
  const propertyOf = (type: string | null, property: string) =>
    definitions.value
      ?.find(item => item.type === type)
      ?.properties.find(item => item.property === property)?.label ?? property
  const shown = computed(
    () =>
      effects.value.merged.length +
      effects.value.withdrawn.length +
      (props.conflicts ? effects.value.conflicts.length : 0),
  )
</script>

<template>
  <Stack v-if="shown" gap="sm">
    <Heading :level="3" size="xs">{{ t('wiki.effect.title') }}</Heading>
    <List class="text-sm">
      <ListItem v-for="item in effects.merged" :key="`merge-${item.from}`">
        <Stack gap="none">
          <Text as="span" size="sm" lang="ja">
            {{
              t('wiki.effect.merged', {
                from: labelOf(item.fromLabel),
                into: labelOf(item.intoLabel),
              })
            }}
          </Text>
          <Text as="span" size="xs" tone="muted">{{ t(`wiki.effect.cause.${item.cause}`) }}</Text>
        </Stack>
      </ListItem>
      <ListItem v-for="item in effects.withdrawn" :key="`withdraw-${item.statement}`">
        <Stack gap="none">
          <Text as="span" size="sm" lang="ja">
            {{
              t('wiki.effect.withdrawn', {
                entry: labelOf(item.entryLabel),
                property: propertyOf(item.type, item.property),
                value: item.value ? valueText(item.value, item.type) : '',
              })
            }}
          </Text>
          <Text as="span" size="xs" tone="muted">
            {{ reasonLabel(item.reason) }}
            <template v-if="item.kept">
              {{ t('wiki.effect.kept', { value: valueText(item.kept, item.type) }) }}
            </template>
          </Text>
        </Stack>
      </ListItem>
      <template v-if="conflicts">
        <ListItem v-for="item in effects.conflicts" :key="`conflict-${item.property}`">
          <Text as="span" size="sm" tone="danger" lang="ja">
            {{
              t('wiki.effect.conflict', {
                into: labelOf(item.intoLabel),
                property: propertyOf(item.type, item.property),
              })
            }}
          </Text>
        </ListItem>
      </template>
    </List>
  </Stack>
</template>

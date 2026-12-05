<script setup lang="ts">
  import { Callout, FormLayout, Panel } from '@hina-ui/vue'
  import { roleLabel } from '~/features/entry/role'
  import type {
    EditableEntry,
    EntryDefinition,
    PropertyDefinition,
  } from '~/features/wiki/editor/draft'
  import {
    groupsOf,
    PANEL_PROPERTIES,
    WIDE_PROPERTIES,
    type PropertyGroup,
  } from '~/features/wiki/editor/layout'
  import { ELSEWHERE } from '~/features/wiki/editor/parts'
  import { codeLabel } from '~/features/wiki/values'

  defineOptions({ name: 'WikiEditorForm' })

  const props = defineProps<{
    entry: Pick<EditableEntry, 'id' | 'type'>
    definition: EntryDefinition
    columns?: 2
  }>()

  const properties = computed(
    () => new Map(props.definition.properties.map(item => [item.property, item])),
  )
  const groups = computed(() =>
    groupsOf(
      props.entry.type,
      props.definition.properties.map(item => item.property),
      ELSEWHERE[props.entry.type],
    ),
  )
  const { t } = useLocaleText()
  const overriding = (group: PropertyGroup) => {
    const found = group.properties
      .map(property => properties.value.get(property))
      .filter(definition => definition?.overrides_character)
    if (!found.length) return null
    return found.every(definition => definition?.shape === 'image')
      ? t('wiki.field.overridesCharacterImage')
      : t('wiki.field.overridesCharacter')
  }
  const panel = (group: PropertyGroup) => {
    const property = group.properties[0]!
    return group.properties.length === 1 && PANEL_PROPERTIES.includes(property)
      ? properties.value.get(property)
      : undefined
  }
  const notesOf = (definition: PropertyDefinition) =>
    Object.entries(definition.code_notes).map(([code, text]) => ({
      term:
        definition.property === 'CREDIT'
          ? roleLabel(code, props.entry.type)
          : codeLabel(definition.property, code),
      text,
    }))
</script>

<template>
  <template v-for="group in groups" :key="group.title">
    <Panel v-if="panel(group)" :title="t(group.title)" :data-section="t(group.title)">
      <template v-if="panel(group)!.clauses.length" #actions>
        <WikiFieldRule
          :label="t(group.title)"
          :clauses="panel(group)!.clauses"
          :notes="notesOf(panel(group)!)"
        />
      </template>
      <Callout v-if="overriding(group)" class="mb-4">{{ overriding(group) }}</Callout>
      <WikiFieldProperty bare :entry="entry.id" :definition="panel(group)!" />
    </Panel>
    <Panel v-else :title="t(group.title)" :data-section="t(group.title)">
      <Callout v-if="overriding(group)" class="mb-4">{{ overriding(group) }}</Callout>
      <FormLayout
        :columns="columns ?? 1"
        :orientation="columns ? 'vertical' : 'responsive'"
        label-width="8rem"
      >
        <WikiFieldProperty
          v-for="property in group.properties"
          :key="property"
          :entry="entry.id"
          :definition="properties.get(property)!"
          :class="columns && WIDE_PROPERTIES.includes(property) ? 'sm:col-span-2' : undefined"
        />
      </FormLayout>
    </Panel>
    <slot :name="`after:${group.title}`" />
  </template>
</template>

<script setup lang="ts">
  import { Empty, Grid, Inline, Panel, Select, Stack } from '@hina-ui/vue'
  import { roleLabel } from '~/features/entry/role'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { creditSections, repeatedCredits, splitColumns } from '~/features/wiki/editor/credits'
  import { emptyValue, type PropertyDefinition } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiWorkCredits' })

  const props = defineProps<{ entry: number; definition: PropertyDefinition; title: string }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE, null)
  const { t } = useLocaleText()
  const view = computed(() => editor.property(props.entry, props.definition.property))
  const type = computed(() => editor.typeOf(props.entry))
  const roles = computed(() => props.definition.codes ?? [])
  const options = computed(() =>
    roles.value.map(code => ({ value: code, label: roleLabel(code, type.value) })),
  )
  const sections = computed(() =>
    creditSections(view.value.values, roles.value).map(section => ({
      ...section,
      label: section.code ? roleLabel(section.code, type.value) : t('wiki.credit.noRole'),
    })),
  )
  const columns = computed(() => splitColumns(sections.value))
  const repeated = computed(() => repeatedCredits(view.value.values))

  function add(code: string) {
    const id = editor.add(props.entry, props.definition.property, { ...emptyValue(), code })
    side?.choose({ kind: 'person', value: id })
  }
</script>

<template>
  <Panel :title="title">
    <template #actions>
      <Inline gap="sm" align="center" :wrap="false">
        <WikiFieldRule
          v-if="definition.clauses.length"
          :label="title"
          :clauses="definition.clauses"
        />
        <Select
          :model-value="null"
          :options="options"
          :placeholder="t('wiki.credit.addRole')"
          :aria-label="t('wiki.credit.addRole')"
          size="sm"
          class="w-44"
          @update:model-value="code => code && add(String(code))"
        />
      </Inline>
    </template>
    <Stack gap="md" class="@container">
      <Grid v-if="sections.length" :cols="1" gap="xl" class="@4xl:grid-cols-2">
        <Stack v-for="(column, index) in columns" :key="index" gap="xl" class="min-w-0">
          <WikiWorkCreditSection
            v-for="section in column"
            :key="section.code"
            :entry="entry"
            :definition="definition"
            :label="section.label"
            :items="section.items"
            :repeated="repeated"
            :addable="Boolean(section.code)"
            @add="add(section.code)"
          />
        </Stack>
      </Grid>
      <Empty v-else :title="t('wiki.credit.empty', { title })" />
      <WikiFieldIssues :entry="entry" :property="definition.property" />
      <WikiFieldDeleted
        v-if="view.deprecated.length"
        :items="view.deprecated"
        :definition="definition"
        :entry="entry"
      />
    </Stack>
  </Panel>
</template>

<script setup lang="ts">
  import {
    Alert,
    Button,
    Inline,
    Input,
    Page,
    PageBody,
    Panel,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Text,
  } from '@hina-ui/vue'
  import { ArrowLeft } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { useMergeFlow } from '~/features/wiki/composables/useMergeFlow'
  import type { EntryStatement } from '~/features/wiki/editor/draft'
  import { refusalText } from '~/features/wiki/editor/issues'
  import { qualifierText, valueText } from '~/features/wiki/value-text'
  import type { MergePageData } from '~~/server/api/pages/entries/[id]/merge/[other].get'

  defineOptions({ name: 'WikiMergeTable' })

  const props = defineProps<{ data: MergePageData }>()
  const { typeName } = useWikiDefinitions()
  const { t } = useLocaleText()
  const flow = useMergeFlow(() => props.data)
  const note = ref('')
  watch(
    () => props.data.merged.id,
    () => {
      note.value = ''
    },
  )

  const describe = (statement: EntryStatement) => {
    const qualifier = qualifierText(statement)
    const text = valueText(statement, props.data.kept.type) || t('wiki.merge.empty')
    return qualifier ? t('wiki.merge.qualified', { text, qualifier }) : text
  }
  const clashing = computed(
    () =>
      new Set(
        flow.conflicts.value
          .filter(item => item.into === props.data.kept.id)
          .map(item => item.property),
      ),
  )
  const rows = computed(() =>
    (props.data.definition?.properties ?? []).flatMap(definition => {
      const of = (entry: MergePageData['kept']) =>
        entry.statements.filter(item => item.property === definition.property)
      const kept = of(props.data.kept)
      const merged = of(props.data.merged)
      if (!kept.length && !merged.length) return []
      return [{ property: definition.property, label: definition.label, sides: [kept, merged] }]
    }),
  )
  const refusals = computed(() =>
    flow.check.value.violations.filter(
      item => item.reason !== 'merge_conflict' || flow.chosen.value,
    ),
  )
</script>

<template>
  <Page size="lg" class="max-md:py-4">
    <WikiPageHead
      :eyebrow="
        t('wiki.merge.eyebrow', {
          type: typeName(data.kept.type),
          label: data.kept.label || t('wiki.check.untitled'),
        })
      "
      :title="t('wiki.merge.title', { label: data.merged.label || t('wiki.check.untitled') })"
      lang="ja"
    >
      <template #actions>
        <Button
          :as="NuxtLink"
          :to="`/entries/${data.kept.id}/edit`"
          variant="outline"
          tone="neutral"
          size="sm"
        >
          <template #icon><ArrowLeft /></template>
          {{ t('wiki.merge.back') }}
        </Button>
      </template>
    </WikiPageHead>
    <PageBody>
      <Panel :title="t('wiki.merge.compare')" :padded="false">
        <Table class="hikari-panel-table">
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('wiki.merge.property') }}</TableHead>
              <TableHead>{{ t('wiki.merge.kept') }}</TableHead>
              <TableHead>{{ t('wiki.merge.merged') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="row in rows"
              :key="row.property"
              :class="clashing.has(row.property) ? 'bg-warning-soft' : undefined"
            >
              <TableCell class="py-3 align-top">
                <Text size="sm" tone="muted">{{ row.label }}</Text>
              </TableCell>
              <TableCell v-for="(side, index) in row.sides" :key="index" class="py-3 align-top">
                <Stack gap="xs">
                  <Text
                    v-for="item in side"
                    :key="item.id"
                    size="sm"
                    lang="ja"
                    class="whitespace-pre-line"
                  >
                    {{ describe(item) }}
                  </Text>
                </Stack>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Panel>
      <WikiMergeConflicts :flow="flow" :preview="data.preview" />
      <WikiSaveEffects :preview="flow.check.value" :conflicts="false" />
      <Alert :open="refusals.length > 0" tone="danger" :title="t('wiki.check.title')">
        <Stack gap="xs">
          <Text v-for="(item, index) in refusals" :key="index" size="sm">
            {{ refusalText(item.reason) }}
          </Text>
        </Stack>
      </Alert>
      <Inline gap="sm" align="center" :wrap="false">
        <Input
          v-model="note"
          :placeholder="t('wiki.save.note')"
          :aria-label="t('wiki.save.note')"
          class="min-w-0 flex-1"
        />
        <Button
          :loading="flow.submitting.value || flow.checking.value"
          :disabled="!flow.ready.value"
          @click="flow.merge(note)"
        >
          {{ t('wiki.merge.submit') }}
        </Button>
      </Inline>
    </PageBody>
  </Page>
</template>

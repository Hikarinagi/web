<script setup lang="ts">
  import { Inline, Stack, Tag, Text } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useEntrySearch } from '~/features/wiki/composables/useEntrySearch'
  import { composer } from '~/features/wiki/editor/compose'
  import { emptyValue, type EntryStatement, type ValueDraft } from '~/features/wiki/editor/draft'
  import type { PickGroup, PickOption } from '~/features/wiki/editor/pick'
  import type { WikiSearchItem } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiEditorSidePickCharacter' })

  type Ref = NonNullable<ValueDraft['target']>

  const props = defineProps<{ appearance: number | null }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const parts = composer(editor)
  const { t } = useLocaleText()
  const live = (id: number, property: EntryStatement['property']) =>
    editor
      .property(id, property)
      .values.filter(item => item.state !== 'removed' && item.state !== 'moved_out')
  const target = (id: number, property: EntryStatement['property']) =>
    live(id, property)[0]?.value.target ?? null

  const work = computed<Ref | null>(() => {
    if (props.appearance !== null) return target(props.appearance, 'WORK')
    const root = editor.root === null ? undefined : editor.entries.value.get(editor.root)
    return root ? { id: root.id, type: root.type, label: root.label } : null
  })
  const current = computed(() =>
    props.appearance === null ? null : (target(props.appearance, 'CHARACTER')?.id ?? null),
  )
  const taken = computed(
    () =>
      new Set(
        parts
          .entriesOf('APPEARANCE')
          .filter(entry => target(entry.id, 'WORK')?.id === work.value?.id)
          .flatMap(entry => target(entry.id, 'CHARACTER')?.id ?? []),
      ),
  )
  const named = (id: number) =>
    live(id, 'NAME').find(item => item.value.text)?.value.text ??
    editor.entries.value.get(id)?.label ??
    ''
  const query = ref(props.appearance === null ? '' : named(props.appearance))
  const keyword = computed(() => query.value.trim())
  const { found, loading } = useEntrySearch(() => keyword.value, ['APPEARANCE'], {
    immediate: true,
  })

  const relatedWorks = computed(() =>
    work.value
      ? [...live(work.value.id, 'GAME_RELATION'), ...live(work.value.id, 'SERIES_RELATION')]
          .flatMap(item => item.value.target?.id ?? [])
          .filter(id => id > 0 && id !== work.value?.id)
      : [],
  )
  const related = shallowRef<WikiSearchItem[]>([])
  watch(
    relatedWorks,
    async (ids, previous) => {
      if (previous && ids.join() === previous.join()) return
      related.value = ids.length
        ? await hikariRequest('/api/v3/wiki/entries', {
            query: { works: ids.slice(0, 20), types: ['APPEARANCE'] },
            toast: false,
          }).catch(() => [])
        : []
    },
    { immediate: true },
  )

  const optionOf = (item: WikiSearchItem): PickOption => {
    const character = item.character_id
    const mine = character !== null && character === current.value
    const inWork =
      item.owner?.id === work.value?.id || (character !== null && taken.value.has(character))
    return {
      value: item.id,
      label: item.label,
      item,
      disabled: mine || inWork || character === null,
      note: mine ? t('wiki.pick.current') : inWork ? t('wiki.pick.inWork') : undefined,
    }
  }
  const create = computed<PickOption>(() => ({
    value: 'create',
    label:
      props.appearance !== null
        ? t('wiki.pick.detach')
        : keyword.value
          ? t('wiki.pick.newCharacter', { name: keyword.value })
          : t('wiki.pick.newCharacterBlank'),
  }))
  const selectableFirst = (options: PickOption[]) =>
    [...options].sort((a, b) => Number(Boolean(a.disabled)) - Number(Boolean(b.disabled)))
  const groups = computed<PickGroup[]>(() => {
    if (keyword.value)
      return found.value.length
        ? [{ label: t('wiki.pick.results'), options: selectableFirst(found.value.map(optionOf)) }]
        : []
    const byWork = new Map<number, PickGroup>()
    for (const item of related.value) {
      const owner = item.owner
      if (!owner) continue
      const group = byWork.get(owner.id) ?? {
        label: t('wiki.pick.related', { work: owner.label }),
        options: [],
      }
      group.options.push(optionOf(item))
      byWork.set(owner.id, group)
    }
    return [...byWork.values()].map(group => ({
      ...group,
      options: selectableFirst(group.options),
    }))
  })
  const options = computed(() => [...groups.value, create.value])
  const note = computed(() => {
    if (!keyword.value) return groups.value.length ? null : t('wiki.pick.castHint')
    return !loading.value && !found.value.length ? t('wiki.pick.none') : null
  })
  const workLine = (item: WikiSearchItem) =>
    !item.owner
      ? ''
      : item.year
        ? t('wiki.pick.workYear', { work: item.owner.label, year: item.year })
        : t('wiki.pick.work', { work: item.owner.label })
  const voiceLine = (item: WikiSearchItem) =>
    item.voices.length
      ? t('wiki.pick.voices', { names: item.voices.join(t('wiki.qualifier.listSeparator')) })
      : t('wiki.pick.noVoice')

  async function choose(value: PickOption['value']) {
    if (value === 'create') return fresh()
    const item = [...found.value, ...related.value].find(entry => entry.id === value)
    if (!item || item.character_id === null) return
    const ref: Ref = { id: item.character_id, type: 'CHARACTER', label: item.label }
    if (props.appearance !== null) {
      parts.attach(props.appearance, ref)
      return side.back()
    }
    if (!work.value) return
    side.settle([parts.cast(work.value, { ref, name: item.label })])
  }

  async function fresh() {
    if (props.appearance !== null) {
      await parts.detach(props.appearance)
      return side.back()
    }
    if (!work.value) return
    const id = parts.cast(work.value)
    const character = target(id, 'CHARACTER')?.id
    if (keyword.value && character)
      editor.add(character, 'NAME', { ...emptyValue(), text: keyword.value })
    side.settle([id])
  }
</script>

<template>
  <WikiEditorSidePickShell
    v-model:query="query"
    :title="appearance === null ? t('wiki.pick.cast') : t('wiki.pick.character')"
    :subtitle="appearance === null ? work?.label : named(appearance)"
    :placeholder="t('wiki.pick.searchCharacter')"
    :options="options"
    :loading="loading"
    @choose="choose"
  >
    <Text v-if="note" size="xs" tone="muted" class="text-pretty">{{ note }}</Text>
    <template #option="{ option }">
      <Inline v-if="!option.item" as="span" gap="sm" align="center" :wrap="false">
        <Plus class="size-4 shrink-0 text-muted" />
        <Text as="span" size="sm" weight="medium" lang="ja" truncate>{{ option.label }}</Text>
      </Inline>
      <Inline v-else as="span" gap="sm" align="center" :wrap="false" class="min-w-0 py-0.5">
        <WikiWorkCastAvatar :image="option.item.image" :name="option.label" />
        <Stack as="span" gap="none" class="min-w-0 flex-1">
          <Text as="span" size="sm" lang="ja" truncate>{{ option.label }}</Text>
          <Text as="span" size="xs" tone="muted" lang="ja" truncate>
            {{ workLine(option.item) }}
          </Text>
          <Text as="span" size="xs" tone="faint" lang="ja" truncate>
            {{ voiceLine(option.item) }}
          </Text>
        </Stack>
        <Tag v-if="option.note" size="sm" class="shrink-0">{{ option.note }}</Tag>
      </Inline>
    </template>
  </WikiEditorSidePickShell>
</template>

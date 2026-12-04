<script setup lang="ts">
  import { Checkbox, Inline, Stack, Tag, Text } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import { roleLabel } from '~/features/entry/role'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useEntrySearch } from '~/features/wiki/composables/useEntrySearch'
  import { composer } from '~/features/wiki/editor/compose'
  import { emptyValue, type ValueDraft } from '~/features/wiki/editor/draft'
  import type { PickOption } from '~/features/wiki/editor/pick'
  import { sameName, type WikiSearchItem } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiEditorSidePickPerson' })

  type Ref = NonNullable<ValueDraft['target']>

  const props = defineProps<{ value: number }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const parts = composer(editor)
  const { t } = useLocaleText()
  const { typeName } = useWikiDefinitions()

  const located = computed(() => {
    const saved = editor.statements.value.get(props.value)
    if (saved) return { entry: saved.entry, property: saved.statement.property }
    const added = editor.draft.value.added.find(item => item.id === props.value)
    return added ? { entry: added.entry, property: added.property } : null
  })
  const current = computed(() => {
    const place = located.value
    if (!place) return null
    return (
      editor.property(place.entry, place.property).values.find(item => item.id === props.value)
        ?.value ?? null
    )
  })
  const credited = computed(() => current.value?.text?.trim() ?? '')
  const voice = computed(() => current.value?.code === 'VOICE')
  const owner = computed(() => {
    const entry = located.value?.entry
    if (entry === undefined) return ''
    const name = editor
      .property(entry, 'NAME')
      .values.find(item => item.state !== 'removed' && item.value.text)?.value.text
    return name ?? editor.entries.value.get(entry)?.label ?? ''
  })
  const subtitle = computed(() => {
    const code = current.value?.code
    const role = code ? roleLabel(code, located.value && editor.typeOf(located.value.entry)) : ''
    return role && owner.value ? t('wiki.pick.subject', { role, owner: owner.value }) : owner.value
  })

  const query = ref(credited.value || current.value?.target?.label || '')
  const keyword = computed(() => query.value.trim())
  const addName = ref(true)
  const { found, loading } = useEntrySearch(
    () => keyword.value,
    voice.value ? ['PERSON'] : ['PERSON', 'ORGANIZATION'],
    { immediate: true },
  )
  const options = computed<PickOption[]>(() => [
    ...found.value.map(item => {
      const mine = item.id === current.value?.target?.id
      return {
        value: item.id,
        label: item.label,
        item,
        disabled: mine,
        note: mine ? t('wiki.pick.current') : undefined,
      }
    }),
    ...(keyword.value
      ? [
          { value: 'create' as const, label: t('wiki.pick.newPerson', { name: keyword.value }) },
          ...(voice.value
            ? []
            : [
                {
                  value: 'organization' as const,
                  label: t('wiki.pick.newOrganization', { name: keyword.value }),
                },
              ]),
        ]
      : []),
  ])
  const note = computed(() => {
    if (!keyword.value) return t('wiki.pick.personHint')
    return !loading.value && !found.value.length ? t('wiki.pick.none') : null
  })
  const knows = (item: WikiSearchItem, name: string) =>
    sameName(item.label, name) || (item.matched !== null && sameName(item.matched, name))
  const workLines = (item: WikiSearchItem) =>
    item.works.map(work =>
      t('wiki.pick.workRoles', {
        work: work.label,
        roles: work.codes
          .map(code => roleLabel(code, work.type))
          .join(t('wiki.qualifier.listSeparator')),
      }),
    )

  function link(target: Ref, fallback: string) {
    const value = current.value
    if (!value) return
    editor.set(props.value, { ...value, target, text: value.text || fallback })
  }

  async function choose(value: PickOption['value']) {
    if (value === 'create' || value === 'organization') return fresh(value)
    const item = found.value.find(entry => entry.id === value)
    if (!item) return
    link({ id: item.id, type: item.type, label: item.label }, item.matched ?? item.label)
    const name = credited.value
    if (addName.value && name && !knows(item, name) && (await editor.borrow(item.id)))
      editor.add(item.id, 'NAME', { ...emptyValue(), text: name })
    side.back()
  }

  function fresh(kind: 'create' | 'organization') {
    const name = keyword.value
    if (!name) return
    const target: Ref =
      kind === 'create'
        ? parts.person(name)
        : {
            id: parts.create('ORGANIZATION', [['NAME', { text: name }]]),
            type: 'ORGANIZATION',
            label: name,
          }
    link(target, name)
    side.settle([...side.stack.value, target.id])
  }
</script>

<template>
  <WikiEditorSidePickShell
    v-model:query="query"
    :title="voice ? t('wiki.pick.voice') : t('wiki.pick.person')"
    :subtitle="subtitle"
    :placeholder="t('wiki.pick.searchPerson')"
    :options="options"
    :loading="loading"
    @choose="choose"
  >
    <Checkbox v-if="credited && found.length" v-model="addName" size="sm">
      {{ t('wiki.pick.addName', { name: credited }) }}
    </Checkbox>
    <Text v-if="note" size="xs" tone="muted" class="text-pretty">{{ note }}</Text>
    <template #option="{ option }">
      <Inline v-if="!option.item" as="span" gap="sm" align="center" :wrap="false">
        <Plus class="size-4 shrink-0 text-muted" />
        <Text as="span" size="sm" weight="medium" lang="ja" truncate>{{ option.label }}</Text>
      </Inline>
      <Stack v-else as="span" gap="none" class="min-w-0 py-0.5">
        <Inline as="span" gap="sm" align="center" :wrap="false" class="min-w-0">
          <Text as="span" size="sm" lang="ja" truncate class="min-w-0">{{ option.label }}</Text>
          <Tag v-if="option.item.type === 'ORGANIZATION'" size="sm" class="shrink-0">
            {{ typeName(option.item.type) }}
          </Tag>
          <Tag v-if="option.note" size="sm" class="ms-auto shrink-0">{{ option.note }}</Tag>
        </Inline>
        <Text v-if="option.item.matched" as="span" size="xs" tone="muted" lang="ja" truncate>
          {{ t('wiki.pick.credited', { name: option.item.matched }) }}
        </Text>
        <Text
          v-for="line in workLines(option.item)"
          :key="line"
          as="span"
          size="xs"
          tone="faint"
          lang="ja"
          truncate
        >
          {{ line }}
        </Text>
      </Stack>
    </template>
  </WikiEditorSidePickShell>
</template>

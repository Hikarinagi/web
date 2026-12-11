<script setup lang="ts">
  import {
    Button,
    Center,
    FormField,
    Inline,
    MultiSelect,
    Space,
    Stack,
    TagsInput,
    Text,
  } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useSortableList } from '~/features/wiki/composables/useSortableList'
  import { repeatedCredits } from '~/features/wiki/editor/credits'
  import { emptyValue, type PropertyDefinition } from '~/features/wiki/editor/draft'
  import type { QualifierKind } from '~/features/wiki/editor/inputs'
  import { codeLabel } from '~/features/wiki/values'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiFieldProperty' })

  const props = defineProps<{
    entry: number
    definition: PropertyDefinition
    label?: string
    bare?: boolean
  }>()
  const editor = inject(ENTRY_EDITOR)!
  const { t } = useLocaleText()
  const name = computed(() => props.label ?? props.definition.label)
  const hint = computed(() =>
    props.definition.volumeless
      ? t('wiki.field.volumeless')
      : props.definition.original_on_series
        ? t('wiki.field.originalOnSeries')
        : props.definition.tiered
          ? t('wiki.field.tiered')
          : undefined,
  )
  const view = computed(() => editor.property(props.entry, props.definition.property))
  const live = computed(() =>
    view.value.values.filter(item => item.state !== 'removed' && item.state !== 'moved_out'),
  )
  const mode = computed(() => {
    const { cardinality, qualifiers, reading, archive, original, shape, move_only } =
      props.definition
    const bare = !qualifiers.length && !reading && !archive && !original && !move_only
    if (bare && cardinality === 'multiple' && (shape === 'text' || shape === 'verbatim'))
      return 'tags'
    if (bare && cardinality === 'multiple' && (shape === 'code' || shape === 'language'))
      return 'chips'
    if (
      bare &&
      cardinality === 'single' &&
      !['entry', 'image', 'credit', 'url', 'identifier'].includes(shape)
    )
      return 'single'
    return 'rows'
  })
  const dirty = computed(() => view.value.values.some(item => item.state !== 'same'))
  const table = computed(() => Boolean(props.bare) && props.definition.shape === 'credit')
  const options = computed(() =>
    props.definition.shape === 'language'
      ? codeOptions('language')
      : (props.definition.codes ?? []).map(value => ({
          value,
          label: codeLabel(props.definition.property, value),
        })),
  )
  const addable = computed(
    () =>
      !props.definition.move_only &&
      (props.definition.cardinality !== 'single' ||
        props.definition.qualifiers.length > 0 ||
        !live.value.length),
  )
  const opened = ref<Record<number, QualifierKind[]>>({})
  const repeated = computed(() =>
    props.definition.shape === 'credit' ? repeatedCredits(view.value.values) : new Set<number>(),
  )
  const sortable = computed(
    () => props.definition.cardinality === 'multiple' && !props.definition.move_only,
  )
  const body = useTemplateRef<ComponentPublicInstance>('body')
  const { step } = useSortableList(body, {
    attribute: 'data-value',
    enabled: sortable,
    ids: () => view.value.values.map(item => item.id),
    arrange: ids => editor.arrange(props.entry, props.definition.property, ids),
  })

  function sync(next: string[], field: 'text' | 'code') {
    const current = live.value.map(item => item.value[field] ?? '')
    for (const item of live.value)
      if (!next.includes(item.value[field] ?? '')) editor.remove(item.id)
    for (const value of next)
      if (!current.includes(value))
        editor.add(props.entry, props.definition.property, { ...emptyValue(), [field]: value })
  }

  function add() {
    const qualifiers = props.definition.qualifiers as QualifierKind[]
    const open: QualifierKind[] = live.value.length
      ? qualifiers.filter(kind => kind === 'period' || kind === 'version')
      : []
    const codes = props.definition.codes ?? []
    const id = editor.add(props.entry, props.definition.property, {
      ...emptyValue(),
      ...(props.definition.shape === 'credit' && codes.length === 1 ? { code: codes[0] } : {}),
    })
    opened.value = { ...opened.value, [id]: open }
  }
</script>

<template>
  <component
    :is="bare ? Stack : FormField"
    :required="bare ? undefined : definition.required"
    :description="bare ? undefined : hint"
    :description-placement="bare ? undefined : 'control'"
  >
    <template v-if="!bare" #label>
      {{ name }}
      <WikiFieldRule v-if="definition.clauses.length" :label="name" :clauses="definition.clauses" />
    </template>
    <Stack gap="xs" class="min-w-0">
      <Text v-if="bare && hint" size="xs" tone="muted">{{ hint }}</Text>
      <Inline v-if="mode === 'tags'" gap="xs" align="center" :wrap="false">
        <TagsInput
          :model-value="live.map(item => item.value.text ?? '')"
          :placeholder="t('wiki.field.typeEnter')"
          :aria-label="name"
          class="min-w-0 flex-1"
          @update:model-value="next => sync(next, 'text')"
        />
        <Space class="w-7 flex-none" />
      </Inline>
      <Inline v-else-if="mode === 'chips'" gap="xs" align="center" :wrap="false">
        <MultiSelect
          :model-value="live.map(item => item.value.code ?? '')"
          :options="options"
          :placeholder="t('common.choose')"
          :aria-label="name"
          class="min-w-0 flex-1"
          @update:model-value="next => sync(next.map(String), 'code')"
        />
        <Space class="w-7 flex-none" />
      </Inline>
      <WikiFieldImages
        v-else-if="bare && definition.shape === 'image'"
        :entry="entry"
        :definition="definition"
        :label="name"
        :view="view"
      />
      <WikiFieldSingle
        v-else-if="mode === 'single'"
        :entry="entry"
        :definition="definition"
        :label="name"
        :view="view"
      />
      <template v-else>
        <Stack
          ref="body"
          :gap="table ? 'none' : 'sm'"
          :class="
            cn(table && view.values.length && 'divide-y divide-line rounded-md border border-line')
          "
        >
          <Inline
            v-for="item in view.values"
            :key="item.id"
            :data-value="item.id"
            :gap="bare ? 'md' : 'none'"
            align="start"
            :wrap="false"
            class="group/sort relative min-w-0"
          >
            <Center
              v-if="sortable"
              :class="
                cn(
                  'h-9 shrink-0',
                  table && 'ms-1 mt-2.5',
                  !bare &&
                    'absolute top-0 -left-9 opacity-0 hn-transition group-focus-within/sort:opacity-100 group-hover/sort:opacity-100 max-md:opacity-100',
                )
              "
            >
              <WikiFieldGrip :disabled="item.id < 0" @step="delta => step(item.id, delta)" />
            </Center>
            <WikiFieldValue
              :item="item"
              :entry="entry"
              :definition="definition"
              :label="name"
              :table="table"
              :open="opened[item.id]"
              :repeated="repeated.has(item.id)"
              class="min-w-0 flex-1"
            />
          </Inline>
        </Stack>
        <Button v-if="addable" variant="link" size="sm" class="self-start" @click="add">
          <template #icon><Plus /></template>
          {{
            live.length || definition.cardinality === 'multiple'
              ? t('wiki.field.add', { name })
              : t('wiki.field.fillIn', { name })
          }}
        </Button>
      </template>
      <WikiFieldBefore v-if="mode !== 'rows' && dirty" :view="view" :definition="definition" />
      <WikiFieldIssues :entry="entry" :property="definition.property" />
      <template v-if="mode !== 'rows'">
        <WikiFieldIssues
          v-for="item in view.values"
          :key="item.id"
          :entry="entry"
          :value="item.id"
        />
      </template>
      <WikiFieldDeleted
        v-if="view.deprecated.length"
        :items="view.deprecated"
        :definition="definition"
        :entry="entry"
      />
    </Stack>
  </component>
</template>

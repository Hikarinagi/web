<script setup lang="ts">
  import { Center, IconButton, Inline, Stack, Tag, Text } from '@hina-ui/vue'
  import { Undo2 } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { roleLabel } from '~/features/entry/role'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useValueCheck } from '~/features/wiki/composables/useValueCheck'
  import type { PropertyDefinition, ValueDraft } from '~/features/wiki/editor/draft'
  import {
    extrasSet,
    qualifiersSet,
    type ExtraKind,
    type QualifierKind,
  } from '~/features/wiki/editor/inputs'
  import type { WorkingValue } from '~/features/wiki/editor/working'
  import { spoilerLabel, type SpoilerLevel } from '~/features/wiki/spoiler'
  import { valueText } from '~/features/wiki/value-text'
  import { LONG_PROPERTIES } from '~/features/wiki/values'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiFieldValue' })

  const props = defineProps<{
    item: WorkingValue
    entry: number
    definition: PropertyDefinition
    label: string
    grouped?: boolean
    open?: QualifierKind[]
    repeated?: boolean
    table?: boolean
    card?: boolean
    ratio?: number
    contain?: boolean
  }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const nav = usePageNav()
  const { t } = useLocaleText()
  const moved = computed(() =>
    props.item.moved === null
      ? null
      : (editor.members.value.find(member => member.id === props.item.moved)?.entry?.label ??
        t('common.untitled')),
  )
  const root = useTemplateRef<ComponentPublicInstance>('root')
  onMounted(() =>
    watch(
      () => route.query.focus,
      focus => {
        const el = root.value?.$el as HTMLElement | undefined
        if (focus !== String(props.item.id) || !el) return
        el.scrollIntoView({ block: 'center' })
        el.querySelector<HTMLElement>('input:not([type=hidden]), textarea')?.focus({
          preventScroll: true,
        })
      },
      { immediate: true },
    ),
  )

  const shown = ref<QualifierKind[]>([
    ...new Set([...qualifiersSet(props.item.value), ...(props.open ?? [])]),
  ])
  const extras = ref<ExtraKind[]>(extrasSet(props.item.value))
  const value = computed({
    get: () => props.item.value,
    set: next => editor.set(props.item.id, next),
  })
  const patch = (fields: Partial<ValueDraft>) => (value.value = { ...value.value, ...fields })
  const inactive = computed(
    () => props.item.state === 'removed' || props.item.state === 'moved_out',
  )
  const shape = computed(() => props.definition.shape)
  const type = computed(() => editor.typeOf(props.entry))
  const long = computed(() => LONG_PROPERTIES.includes(props.definition.property))
  const rating = computed(() => {
    const media = value.value.media
    return media
      ? (editor.draft.value.rated[media.id] ?? { sexual: media.sexual, violence: media.violence })
      : { sexual: null, violence: null }
  })
  const fresh = computed(() => props.entry < 0)
  const check = useValueCheck(
    () => props.item,
    () => props.definition,
    () => props.entry,
  )
  const tone = computed(() => {
    if (props.item.state === 'same' || (fresh.value && props.item.state === 'added'))
      return props.card ? 'border-line' : 'border-transparent'
    if (props.item.state === 'added' || props.item.state === 'moved_in') return 'border-success'
    if (inactive.value) return 'border-danger'
    return 'border-accent'
  })

  const relocatable = computed(() => {
    const type = editor.members.value.find(member => member.id === props.entry)?.type
    return (
      props.item.id > 0 &&
      editor.members.value.some(member => member.id !== props.entry && member.type === type)
    )
  })

  function remove() {
    if (props.item.state === 'added') editor.revert(props.item.id)
    else editor.remove(props.item.id)
  }

  const menu = computed(() => ({
    label: props.label,
    added: props.item.state === 'added',
    definition: props.definition,
    value: value.value,
    shown: shown.value,
    extras: extras.value,
    roles: props.grouped
      ? (props.definition.codes ?? []).map(code => ({
          value: code,
          label: roleLabel(code, type.value),
        }))
      : undefined,
    relocatable: relocatable.value,
  }))
  const actions = {
    qualify: (kind: QualifierKind) => shown.value.push(kind),
    extra: (kind: ExtraKind) => extras.value.push(kind),
    spoiler: (level: SpoilerLevel) => patch({ spoiler: level }),
    recode: (code: string) => patch({ code }),
    relocate: () =>
      nav.query({ move: `${props.entry}|${props.definition.property}|${props.item.id}` }),
    remove,
  }
</script>

<template>
  <Stack
    ref="root"
    gap="xs"
    :class="
      cn(
        card
          ? 'rounded-md border p-2'
          : table
            ? 'border-l-2 px-3 py-2.5'
            : '-ml-3 border-l-2 pl-2.5',
        tone,
      )
    "
  >
    <Inline v-if="inactive" gap="sm" align="center" :wrap="false" class="min-h-9">
      <Text size="sm" tone="muted" class="min-w-0 flex-1 truncate line-through">
        {{
          valueText({ ...item.value, property: definition.property }, type) || t('wiki.field.blank')
        }}
      </Text>
      <Text v-if="item.state === 'moved_out' && moved" size="xs" tone="muted" class="shrink-0">
        {{ t('wiki.field.movedTo', { name: moved }) }}
      </Text>
      <IconButton
        :label="t('common.restore')"
        variant="ghost"
        tone="neutral"
        size="sm"
        @click="editor.revert(item.id)"
      >
        <Undo2 />
      </IconButton>
    </Inline>
    <Inline v-else gap="xs" align="start" :wrap="false">
      <Stack class="@container min-w-0 flex-1">
        <WikiFieldEntry
          v-if="shape === 'entry'"
          v-model="value"
          :entry="entry"
          :definition="definition"
          :label="label"
          :invalid="check.invalid.value"
        />
        <WikiFieldIdentifier
          v-else-if="shape === 'identifier' || shape === 'url'"
          v-model="value"
          :definition="definition"
          :label="label"
          :invalid="check.invalid.value"
        />
        <WikiFieldCredit
          v-else-if="shape === 'credit'"
          v-model="value"
          :definition="definition"
          :type="type"
          :label="label"
          :value="item.id"
          :grouped="grouped"
          :invalid="check.invalid.value"
        />
        <WikiFieldImage
          v-else-if="shape === 'image'"
          v-model="value"
          :label="label"
          :card="card"
          :ratio="ratio"
          :contain="contain"
          :rating="rating"
          :trim="
            definition.property === 'TITLE_LOGO'
              ? 'logo'
              : definition.property === 'IMAGE' && type === 'APPEARANCE'
                ? 'portrait'
                : undefined
          "
          @rate="next => value.media && editor.rate(item.id, value.media, next)"
        >
          <template #menu><WikiFieldMenu v-bind="menu" v-on="actions" /></template>
        </WikiFieldImage>
        <WikiFieldSimple v-else v-model="value" :definition="definition" :label="label" />
      </Stack>
      <Center v-if="value.spoiler !== 'NONE' && !card" class="h-9 shrink-0">
        <Tag tone="warning" size="sm">{{ spoilerLabel(value.spoiler) }}</Tag>
      </Center>
      <Center v-if="!card" class="h-9 shrink-0">
        <WikiFieldMenu v-bind="menu" v-on="actions" />
      </Center>
    </Inline>
    <WikiFieldExtras v-if="!inactive" v-model="value" v-model:extras="extras" />
    <WikiFieldQualifiers
      v-if="!inactive"
      v-model="value"
      v-model:shown="shown"
      :versions="editor.versions.value"
    />
    <Text v-if="repeated && !inactive" size="xs" tone="warning">{{
      t('wiki.credit.duplicate')
    }}</Text>
    <WikiFieldIssues :entry="entry" :value="item.id" :own="check.message.value">
      <template v-if="check.moved.value" #default>
        <WikiFieldRelease :game="entry" :value="item.id" :link="check.moved.value" />
      </template>
    </WikiFieldIssues>
    <WikiFieldChange
      v-if="!inactive && !(fresh && item.state === 'added')"
      :item="item"
      :type="type"
      :long="long"
      :image="shape === 'image'"
      @revert="editor.revert(item.id)"
    />
  </Stack>
</template>

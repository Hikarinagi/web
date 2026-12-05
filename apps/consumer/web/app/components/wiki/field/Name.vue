<script setup lang="ts">
  import {
    Autocomplete,
    Button,
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuSeparator,
    IconButton,
    Inline,
    Link,
    Stack,
    Text,
    type AutocompleteOption,
    type AutocompleteSelection,
    type CompletionContext,
  } from '@hina-ui/vue'
  import { Link2, Search, UserRound } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useEntryNames } from '~/features/wiki/composables/useEntryNames'
  import { useEntrySearch } from '~/features/wiki/composables/useEntrySearch'
  import { emptyValue, type ValueDraft } from '~/features/wiki/editor/draft'
  import { describeFound, sameName } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiFieldName' })

  const props = defineProps<{ label: string; value: number; placeholder?: string }>()
  const model = defineModel<Pick<ValueDraft, 'text' | 'target'>>({ required: true })
  const editor = inject(ENTRY_EDITOR, null)
  const side = inject(EDITOR_SIDE, null)
  const open = (id: number) => (side ? side.push(id) : navigateTo(`/entries/${id}/edit`))
  const { typeName } = useWikiDefinitions()
  const { t } = useLocaleText()

  const text = computed(() => model.value.text ?? '')
  const target = computed(() => model.value.target)
  const edited = ref(false)

  function find() {
    side?.choose({ kind: 'person', value: props.value })
  }

  const { found, loading } = useEntrySearch(() => text.value, ['PERSON', 'ORGANIZATION'])
  const FIND = 'find'
  const options = computed<AutocompleteOption[]>(() => [
    ...found.value.map(item => ({
      value: item.id,
      label: item.label,
      description: item.matched
        ? t('wiki.pick.credited', { name: item.matched })
        : describeFound(item, typeName(item.type)),
    })),
    ...(text.value.trim() && side ? [{ value: FIND, label: t('wiki.field.findOther') }] : []),
  ])
  const differs = computed(
    () => Boolean(target.value && text.value.trim()) && !sameName(text.value, target.value!.label),
  )
  const names = useEntryNames(
    () => target.value?.id ?? null,
    () => edited.value && differs.value,
  )
  const unknown = computed(
    () =>
      edited.value &&
      differs.value &&
      names.value !== null &&
      !names.value.some(name => sameName(name, text.value)),
  )

  function fill(option: AutocompleteOption, context: CompletionContext) {
    const item = found.value.find(entry => entry.id === option.value)
    return {
      range: [0, context.text.length] as [number, number],
      text: item ? (item.matched ?? item.label) : context.text,
    }
  }

  function input(value: string) {
    edited.value = true
    model.value = { ...model.value, text: value || null }
  }

  function pick(selection: AutocompleteSelection) {
    if (selection.option.value === FIND) {
      find()
      return
    }
    const item = found.value.find(entry => entry.id === selection.option.value)
    if (!item) return
    edited.value = false
    model.value = {
      text: item.matched ?? item.label,
      target: { id: item.id, type: item.type, label: item.label },
    }
  }

  function leave(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    if (next && (event.currentTarget as Node).contains(next)) return
    if (!text.value.trim() && target.value)
      model.value = { ...model.value, text: target.value.label }
  }

  async function addName(id: number, name: string) {
    if (!editor || (id > 0 && !(await editor.borrow(id)))) return
    editor.add(id, 'NAME', { ...emptyValue(), text: name })
  }
</script>

<template>
  <Stack gap="xs" class="min-w-0" @focusout="leave">
    <Autocomplete
      :model-value="text"
      :options="options"
      :loading="loading"
      :get-completion="fill"
      :aria-label="props.label"
      :placeholder="placeholder ?? t('common.name')"
      lang="ja"
      @update:model-value="input"
      @select="pick"
    >
      <template #trailing>
        <DropdownMenu v-if="target" align="end">
          <IconButton
            :label="t('wiki.credit.linked', { name: target.label })"
            variant="ghost"
            tone="accent"
            size="xs"
          >
            <UserRound />
          </IconButton>
          <template #content>
            <DropdownMenuItem v-if="target.id > 0 || side" @select="open(target.id)">
              {{ t('wiki.field.open', { name: target.label }) }}
            </DropdownMenuItem>
            <DropdownMenuItem v-if="side" @select="find">
              {{ t('wiki.field.relink') }}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem @select="model = { ...model, target: null }">
              {{ t('wiki.field.unlink') }}
            </DropdownMenuItem>
          </template>
        </DropdownMenu>
        <IconButton
          v-else-if="text.trim() && side"
          :label="t('wiki.credit.link')"
          variant="ghost"
          tone="neutral"
          size="xs"
          @click="find"
        >
          <Link2 />
        </IconButton>
      </template>
      <template #option="{ option }">
        <Inline v-if="option.value === FIND" gap="sm" align="center" :wrap="false">
          <Search class="size-4 text-muted" />
          <Text as="span" size="sm">{{ t('wiki.field.findOther') }}</Text>
        </Inline>
        <Stack v-else gap="none" class="min-w-0">
          <Text as="span" size="sm" lang="ja" truncate>{{ option.label }}</Text>
          <Text as="span" size="xs" tone="muted" lang="ja" truncate>
            {{ option.description }}
          </Text>
        </Stack>
      </template>
    </Autocomplete>
    <Text v-if="differs && target" size="xs" tone="muted">
      <LocaleMessage keypath="wiki.field.alias">
        <template #name>
          <Link as="button" type="button" lang="ja" @click="open(target.id)">
            {{ target.label }}
          </Link>
        </template>
      </LocaleMessage>
    </Text>
    <Inline v-if="unknown && target" gap="sm" align="baseline">
      <Text size="xs" tone="warning" lang="ja">
        {{ t('wiki.field.missingName', { owner: target.label, name: text.trim() }) }}
      </Text>
      <Button size="sm" variant="link" @click="addName(target.id, text.trim())">
        {{ t('wiki.field.addName') }}
      </Button>
    </Inline>
  </Stack>
</template>

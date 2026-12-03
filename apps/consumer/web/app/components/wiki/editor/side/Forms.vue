<script setup lang="ts">
  import {
    Button,
    Card,
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuSub,
    Empty,
    Heading,
    IconButton,
    Inline,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { Ellipsis, Plus } from '@lucide/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import { entryState, type EntryStatement } from '~/features/wiki/editor/draft'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiEditorSideForms' })

  const props = defineProps<{ appearance: number; label: string }>()
  const { t } = useLocaleText()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const parts = composer(editor)
  const { can } = useCreatorPermissions()
  const deletable = computed(() => can(WIKI_PERMISSIONS.DELETE))
  const live = (id: number, property: EntryStatement['property']) =>
    editor
      .property(id, property)
      .values.filter(item => item.state !== 'removed' && item.state !== 'moved_out')
  const forms = computed(() =>
    parts
      .entriesOf('FORM')
      .filter(entry =>
        live(entry.id, 'APPEARANCE').some(item => item.value.target?.id === props.appearance),
      )
      .map(entry => ({
        id: entry.id,
        name:
          live(entry.id, 'NAME').find(item => item.value.text)?.value.text ??
          editor.entries.value.get(entry.id)?.label ??
          '',
        image: live(entry.id, 'IMAGE')[0]?.value.media ?? null,
        state: entryState(
          editor.draft.value,
          statement => editor.statements.value.get(statement)?.entry,
          entry.id,
        ),
      })),
  )

  function add() {
    const id = parts.create('FORM', [
      ['APPEARANCE', { target: { id: props.appearance, type: 'APPEARANCE', label: props.label } }],
    ])
    side.push(id)
  }

  const others = computed(() => {
    const work = live(props.appearance, 'WORK')[0]?.value.target?.id
    return parts
      .entriesOf('APPEARANCE')
      .filter(
        entry =>
          entry.id !== props.appearance &&
          entryState(
            editor.draft.value,
            statement => editor.statements.value.get(statement)?.entry,
            entry.id,
          ) !== 'deleted' &&
          live(entry.id, 'WORK').some(item => item.value.target?.id === work),
      )
      .map(entry => ({ id: entry.id, label: editor.entries.value.get(entry.id)?.label ?? '' }))
  })

  function erase(id: number, on: boolean) {
    parts.erase(id, on)
    if (on && side.top.value === id) side.back()
  }

  function rehome(form: number, appearance: { id: number; label: string }) {
    const current = live(form, 'APPEARANCE')[0]
    if (!current) return
    editor.set(current.id, {
      ...current.value,
      target: { id: appearance.id, type: 'APPEARANCE', label: appearance.label },
    })
    if (side.top.value === form) side.back()
  }
</script>

<template>
  <Stack gap="md" :data-section="t('wiki.side.forms')">
    <Inline gap="sm" align="center" :wrap="false">
      <Heading :level="3" size="sm" class="min-w-0 flex-1">
        {{ t('wiki.side.forms') }}
        <Text v-if="forms.length" as="span" size="sm" tone="muted" class="tabular-nums">
          {{ forms.length }}
        </Text>
      </Heading>
      <Button size="sm" variant="ghost" tone="neutral" @click="add">
        <template #icon><Plus /></template>
        {{ t('wiki.side.addForm') }}
      </Button>
    </Inline>
    <Empty v-if="!forms.length" size="sm" :title="t('wiki.side.noForms')" />
    <Card v-else :padded="false" class="p-1">
      <Stack gap="xs">
        <WikiEditorRow
          v-for="form in forms"
          :key="form.id"
          :label="form.name || t('wiki.check.untitled')"
          :state="form.state"
          :active="side.top.value === form.id"
          @open="side.push(form.id)"
        >
          <WikiWorkCastAvatar :image="form.image" :name="form.name" />
          <Text
            as="span"
            size="sm"
            lang="ja"
            truncate
            :class="cn('min-w-0 flex-1', form.state === 'deleted' && 'line-through')"
          >
            {{ form.name || t('wiki.check.untitled') }}
          </Text>
          <template v-if="form.id < 0 || deletable || others.length" #menu>
            <DropdownMenu align="end">
              <IconButton :label="t('wiki.side.formMore')" variant="ghost" tone="neutral" size="sm">
                <Ellipsis />
              </IconButton>
              <template #content>
                <DropdownMenuSub
                  v-if="others.length && form.state !== 'deleted'"
                  :label="t('wiki.side.moveForm')"
                  class="max-h-80 overflow-y-auto"
                >
                  <DropdownMenuItem
                    v-for="other in others"
                    :key="other.id"
                    @select="rehome(form.id, other)"
                  >
                    {{ other.label || t('wiki.check.untitled') }}
                  </DropdownMenuItem>
                </DropdownMenuSub>
                <DropdownMenuItem v-if="form.id < 0" @select="erase(form.id, true)">
                  {{ t('wiki.cast.uncreate') }}
                </DropdownMenuItem>
                <DropdownMenuItem
                  v-else-if="deletable && form.state === 'deleted'"
                  @select="erase(form.id, false)"
                >
                  {{ t('wiki.cast.undoDelete') }}
                </DropdownMenuItem>
                <DropdownMenuItem v-else-if="deletable" @select="erase(form.id, true)">
                  {{ t('wiki.side.deleteForm') }}
                </DropdownMenuItem>
              </template>
            </DropdownMenu>
          </template>
        </WikiEditorRow>
      </Stack>
    </Card>
  </Stack>
</template>

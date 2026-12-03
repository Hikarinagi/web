import type { MaybeRefOrGetter } from 'vue'
import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
import { composer } from '~/features/wiki/editor/compose'
import { emptyValue, isBlank, type ValueDraft } from '~/features/wiki/editor/draft'

type Field = 'NAME' | 'CREDIT'
type Fact = 'CAST_ROLE' | 'PROTAGONIST' | 'CAPTURABLE'
type Tracked = Field | Fact

export function useCastEntry(appearance: MaybeRefOrGetter<number>) {
  const editor = inject(ENTRY_EDITOR)!
  const id = computed(() => toValue(appearance))
  const definition = computed(() => editor.definitions.value.get('APPEARANCE'))
  const field = (property: Tracked) =>
    definition.value?.properties.find(item => item.property === property)
  const view = (property: Tracked | 'IMAGE' | 'CHARACTER', entry = id.value) =>
    editor.property(entry, property)
  const live = (property: Tracked | 'IMAGE' | 'CHARACTER', entry = id.value) =>
    view(property, entry).values.filter(
      item => item.state !== 'removed' && item.state !== 'moved_out',
    )
  const general = (property: Fact) =>
    live(property).find(item => !item.value.versions.length) ?? null
  const voices = computed(() => live('CREDIT').filter(item => item.value.code === 'VOICE'))
  type Voice = (typeof voices.value)[number]
  const created = computed(() => id.value < 0)
  const character = computed(() => live('CHARACTER')[0]?.value.target?.id ?? null)
  const holder = computed(() =>
    created.value && character.value !== null && character.value < 0 ? character.value : id.value,
  )
  const named = computed(() =>
    live('NAME', holder.value).filter(item => !item.value.language && !item.value.versions.length),
  )
  const label = computed(() => named.value[0] ?? null)
  const image = computed(
    () =>
      live('IMAGE')[0]?.value.media ??
      (character.value === null ? null : live('IMAGE', character.value)[0]?.value.media) ??
      null,
  )
  const touched = (property: Tracked) =>
    !created.value && view(property).values.some(item => item.state !== 'same')
  const dirty = computed(
    () =>
      created.value ||
      (['NAME', 'CREDIT', 'CAST_ROLE', 'PROTAGONIST', 'CAPTURABLE'] as const).some(touched),
  )
  const deleted = computed(() => id.value in editor.draft.value.deleted)
  const linked = computed(() => {
    const item = live('CHARACTER')[0]
    const target = item?.value.target
    if (
      !item ||
      !target ||
      (item.state !== 'changed' && !(item.state === 'added' && target.id > 0))
    )
      return null
    return { id: item.id, target, changed: item.state === 'changed' }
  })
  function unlink() {
    const current = linked.value
    if (!current?.changed) return
    if (current.target.id < 0) editor.uncreate(current.target.id)
    else editor.revert(current.id)
  }

  function write(
    property: Tracked,
    current: { id: number } | null,
    next: ValueDraft,
    entry = id.value,
  ) {
    if (current) {
      if (isBlank(next)) editor.remove(current.id)
      else editor.set(current.id, next)
    } else if (!isBlank(next)) editor.add(entry, property, next)
  }

  function mark(property: 'PROTAGONIST' | 'CAPTURABLE') {
    return computed({
      get: () => general(property)?.value.code === 'YES',
      set: on => {
        const current = general(property)
        if (on) write(property, current, { ...(current?.value ?? emptyValue()), code: 'YES' })
        else if (current?.value.code === 'YES') editor.remove(current.id)
      },
    })
  }

  const partial = (property: 'PROTAGONIST' | 'CAPTURABLE') =>
    computed(() => {
      const items = live(property).filter(
        item => item.value.versions.length && item.value.code === 'YES',
      )
      return items.length
        ? {
            focus: items[0]!.id,
            versions: items.flatMap(item => item.value.versions.map(version => version.label)),
          }
        : null
    })

  const fallback = computed(() => editor.entries.value.get(id.value)?.label ?? '')
  const name = computed({
    get: () => label.value?.value.text ?? fallback.value,
    set: text => {
      if (!label.value && text === fallback.value) return
      write(
        'NAME',
        label.value,
        { ...(label.value?.value ?? emptyValue()), text: text || null },
        holder.value,
      )
    },
  })
  function setVoice(
    voice: Voice | null,
    next: Pick<ValueDraft, 'text' | 'target'>,
    versions: ValueDraft['versions'] = [],
  ) {
    write('CREDIT', voice, {
      ...(voice?.value ?? { ...emptyValue(), versions }),
      ...next,
      code: 'VOICE',
    })
  }

  function setVersions(voice: Voice, versions: ValueDraft['versions']) {
    editor.set(voice.id, { ...voice.value, versions })
  }
  const role = computed({
    get: () => general('CAST_ROLE')?.value.code ?? null,
    set: code => {
      const current = general('CAST_ROLE')
      write('CAST_ROLE', current, { ...(current?.value ?? emptyValue()), code })
    },
  })

  return {
    editor,
    field,
    view,
    label,
    voices,
    image,
    created,
    touched,
    dirty,
    deleted,
    linked,
    unlink,
    erase: (on: boolean) => composer(editor).erase(id.value, on),
    name,
    setVoice,
    setVersions,
    removeVoice: (voice: Voice) => editor.remove(voice.id),
    role,
    protagonist: mark('PROTAGONIST'),
    capturable: mark('CAPTURABLE'),
    partialProtagonist: partial('PROTAGONIST'),
    partialCapturable: partial('CAPTURABLE'),
    others: computed(() => Math.max(live('NAME', holder.value).length - 1, 0)),
  }
}

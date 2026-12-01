<script setup lang="ts">
  import { Text } from '@hina-ui/vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import type { ValueDraft } from '~/features/wiki/editor/draft'
  import type { WikiSearchItem } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiWorkCastRelink' })

  type Ref = NonNullable<ValueDraft['target']>

  const props = defineProps<{ work: Ref | null; exclude: number[] }>()
  const editor = inject(ENTRY_EDITOR)!
  const parts = composer(editor)
  const route = useRoute()
  const nav = usePageNav()
  const active = usePageActive()
  const { t } = useLocaleText()
  const loading = ref(false)

  const asked = computed(() => {
    const value = route.query.link
    if (value === 'new') return props.work ? 'new' : null
    const id = Number(value)
    return Number.isInteger(id) && id !== 0 ? id : null
  })
  const open = computed(() => active.value && asked.value !== null)

  async function pick(item: WikiSearchItem) {
    const target = asked.value
    if (target === null) return
    loading.value = true
    try {
      const picked = await hikariRequest('/api/v3/wiki/entries/{id}', { path: { id: item.id } })
      const character = picked.statements.find(
        statement => statement.property === 'CHARACTER' && statement.status !== 'DEPRECATED',
      )?.target
      if (!character) return
      const ref = { id: character.id, type: character.type, label: item.label }
      if (target === 'new' && props.work) parts.cast(props.work, { ref, name: item.label })
      else if (target !== 'new') parts.attach(target, ref)
      await nav.close(['link'])
    } finally {
      loading.value = false
    }
  }
</script>

<template>
  <WikiEditorPick
    :open="open"
    :title="asked === 'new' ? t('wiki.compose.existingCharacter') : t('wiki.compose.relink')"
    :types="['APPEARANCE']"
    :exclude="exclude"
    :confirm="t('wiki.compose.relinkConfirm')"
    :ready="!loading"
    :placeholder="t('wiki.compose.relinkPlaceholder')"
    @close="nav.close(['link'])"
    @pick="pick"
  >
    <Text size="xs" tone="muted">
      {{ asked === 'new' ? t('wiki.compose.attachHint') : t('wiki.compose.relinkHint') }}
    </Text>
  </WikiEditorPick>
</template>

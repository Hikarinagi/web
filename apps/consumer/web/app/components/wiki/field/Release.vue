<script setup lang="ts">
  import { Button, DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@hina-ui/vue'
  import { ChevronDown } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import { emptyValue } from '~/features/wiki/editor/draft'
  import type { ValueCheck } from '~/features/wiki/editor/problems'

  defineOptions({ name: 'WikiFieldRelease' })

  const props = defineProps<{
    game: number
    value: number
    link: NonNullable<ValueCheck['elsewhere']>
  }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE, null)
  const nav = usePageNav()
  const parts = composer(editor)
  const { t } = useLocaleText()
  const releases = computed(() =>
    parts.releasesOf(props.game).map(entry => ({
      id: entry.id,
      title: parts.first(entry.id, 'TITLE')?.text || t('wiki.version.untitledProduct'),
    })),
  )

  function move(release: number | null) {
    const id =
      release ??
      parts.release({
        id: props.game,
        type: 'GAME',
        label: editor.entries.value.get(props.game)?.label ?? '',
      })
    const added = editor.add(id, props.link.property, {
      ...emptyValue(),
      code: props.link.code,
      text: props.link.text,
    })
    editor.revert(props.value)
    if (side) side.open(id, added)
    else void nav.query({ focus: String(added) })
  }
</script>

<template>
  <DropdownMenu v-if="releases.length" align="start">
    <Button variant="link" size="sm">
      {{ t('wiki.identifier.toRelease') }}
      <template #trailing><ChevronDown /></template>
    </Button>
    <template #content>
      <DropdownMenuItem v-for="item in releases" :key="item.id" @select="move(item.id)">
        {{ item.title }}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="move(null)">{{ t('wiki.release.create') }}</DropdownMenuItem>
    </template>
  </DropdownMenu>
  <Button v-else variant="link" size="sm" @click="move(null)">
    {{ t('wiki.identifier.toNewRelease') }}
  </Button>
</template>

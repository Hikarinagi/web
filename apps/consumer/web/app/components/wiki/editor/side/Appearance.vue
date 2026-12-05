<script setup lang="ts">
  import {
    Button,
    DropdownMenu,
    DropdownMenuItem,
    Heading,
    IconButton,
    Inline,
    Skeleton,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { Ellipsis, Link2 } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'

  defineOptions({ name: 'WikiEditorSideAppearance' })

  const props = defineProps<{ appearance: number }>()
  const { t } = useLocaleText()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const nav = usePageNav()
  const own = computed(() => editor.definitions.value.get('APPEARANCE'))
  const shared = computed(() => editor.definitions.value.get('CHARACTER'))
  const character = computed(
    () =>
      editor
        .property(props.appearance, 'CHARACTER')
        .values.find(item => item.state !== 'removed' && item.state !== 'moved_out')?.value
        .target ?? null,
  )
  const label = computed(
    () =>
      editor
        .property(props.appearance, 'NAME')
        .values.find(item => item.state !== 'removed' && item.value.text)?.value.text ??
      character.value?.label ??
      editor.entries.value.get(props.appearance)?.label ??
      '',
  )
  const ready = computed(() => {
    const id = character.value?.id
    return id !== undefined && (id < 0 || editor.entries.value.has(id))
  })
  watch(
    () => character.value?.id,
    id => {
      if (id !== undefined && id > 0) void editor.borrow(id)
    },
    { immediate: true },
  )
</script>

<template>
  <Stack gap="xl">
    <Stack v-if="own" gap="md" :data-section="t('wiki.side.work')">
      <Heading :level="3" size="sm">{{ t('wiki.side.work') }}</Heading>
      <WikiEditorForm :entry="{ id: appearance, type: 'APPEARANCE' }" :definition="own" />
    </Stack>
    <Stack v-if="character && shared" gap="md" :data-section="t('common.kind.character')">
      <Inline gap="sm" align="center" :wrap="false">
        <Stack gap="none" class="min-w-0 flex-1">
          <Heading :level="3" size="sm">{{ t('common.kind.character') }}</Heading>
          <Text size="xs" tone="muted" lang="ja" truncate>{{ character.label }}</Text>
        </Stack>
        <Button
          size="sm"
          variant="ghost"
          tone="neutral"
          class="shrink-0"
          @click="side.choose({ kind: 'character', appearance })"
        >
          <template #icon><Link2 /></template>
          {{ t('wiki.side.changeCharacter') }}
        </Button>
        <DropdownMenu v-if="character.id > 0" align="end">
          <IconButton
            :label="t('wiki.side.characterMore')"
            variant="ghost"
            tone="neutral"
            size="sm"
          >
            <Ellipsis />
          </IconButton>
          <template #content>
            <DropdownMenuItem @select="nav.push(`/entries/${character.id}/history`)">
              {{ t('wiki.frame.allHistory') }}
            </DropdownMenuItem>
            <DropdownMenuItem @select="nav.push(`/entries/${character.id}/merge`)">
              {{ t('wiki.frame.merge') }}
            </DropdownMenuItem>
          </template>
        </DropdownMenu>
      </Inline>
      <WikiEditorForm
        v-if="ready"
        :entry="{ id: character.id, type: 'CHARACTER' }"
        :definition="shared"
      />
      <Skeleton v-else class="h-32" />
    </Stack>
    <WikiEditorSideForms :appearance="appearance" :label="label" />
  </Stack>
</template>

<script setup lang="ts">
  import {
    Button,
    DropdownMenu,
    DropdownMenuItem,
    Empty,
    IconButton,
    Inline,
    ScrollArea,
    Skeleton,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { Ellipsis, Plus, X } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'

  defineOptions({ name: 'WikiEditorSidePage' })

  const props = defineProps<{ id: number; secondary?: boolean }>()
  const { t } = useLocaleText()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE)!
  const nav = usePageNav()
  const failed = ref<number | null>(null)
  const area = useTemplateRef<InstanceType<typeof ScrollArea>>('area')
  const body = useTemplateRef<ComponentPublicInstance>('body')
  const viewport = computed(() => area.value?.viewport ?? null)
  let bottom = false
  const atBottom = (element: HTMLElement) =>
    element.scrollTop + element.clientHeight >= element.scrollHeight - 4
  useEventListener(
    viewport,
    'scroll',
    () => {
      if (viewport.value) bottom = atBottom(viewport.value)
    },
    { passive: true },
  )
  useResizeObserver([viewport, () => unrefElement(body)], () => {
    const element = viewport.value
    if (!element) return
    if (bottom) {
      element.scrollTop = element.scrollHeight
      return
    }
    const focused = document.activeElement
    if (focused instanceof HTMLElement && element.contains(focused))
      focused.scrollIntoView({ block: 'nearest' })
  })
  const known = computed(() => editor.entries.value.get(props.id) ?? null)
  const created = computed(
    () => editor.draft.value.created.find(item => item.id === props.id) ?? null,
  )
  const type = computed(() => known.value?.type ?? created.value?.type ?? null)
  const definition = computed(() =>
    type.value ? editor.definitions.value.get(type.value) : undefined,
  )
  const next = computed(
    () => !props.secondary && props.id < 0 && created.value?.type === 'APPEARANCE',
  )
  const nameOf = (entry: number) =>
    (['TITLE', 'NAME'] as const)
      .flatMap(property => editor.property(entry, property).values)
      .find(item => item.state !== 'removed' && item.value.text)?.value.text
  const title = computed(() => {
    if (!type.value) return ''
    const character =
      type.value === 'APPEARANCE'
        ? editor.property(props.id, 'CHARACTER').values.find(item => item.state !== 'removed')
            ?.value.target
        : undefined
    return (
      nameOf(props.id) ||
      (character ? nameOf(character.id) || character.label : '') ||
      known.value?.label ||
      t('wiki.check.untitled')
    )
  })
  watch(
    () => props.id,
    id => {
      if (id < 0 || editor.entries.value.has(id)) return
      failed.value = null
      void editor.borrow(id).then(entry => {
        if (!entry && props.id === id) failed.value = id
      })
    },
    { immediate: true },
  )
</script>

<template>
  <Stack gap="none" class="h-full min-h-0">
    <Inline
      gap="xs"
      align="center"
      :wrap="false"
      class="h-14 shrink-0 border-b border-line ps-3 pe-2"
    >
      <Stack gap="none" class="min-w-0 flex-1 ps-1">
        <Text v-if="definition" size="xs" tone="muted" truncate>{{ definition.label }}</Text>
        <Text size="sm" weight="semibold" lang="ja" truncate>{{ title }}</Text>
      </Stack>
      <Button
        v-if="next"
        size="sm"
        variant="ghost"
        tone="neutral"
        class="shrink-0"
        @click="side.choose({ kind: 'cast' })"
      >
        <template #icon><Plus /></template>
        {{ t('wiki.side.next') }}
      </Button>
      <DropdownMenu v-if="id > 0 && known" align="end">
        <IconButton :label="t('wiki.frame.more')" variant="ghost" tone="neutral" size="sm">
          <Ellipsis />
        </IconButton>
        <template #content>
          <DropdownMenuItem @select="nav.push(`/entries/${id}/history`)">
            {{ t('wiki.frame.allHistory') }}
          </DropdownMenuItem>
          <DropdownMenuItem @select="nav.push(`/entries/${id}/merge`)">
            {{ t('wiki.frame.merge') }}
          </DropdownMenuItem>
        </template>
      </DropdownMenu>
      <IconButton
        :label="t('wiki.frame.close')"
        variant="ghost"
        tone="neutral"
        size="sm"
        @click="secondary ? side.back() : side.close()"
      >
        <X />
      </IconButton>
    </Inline>
    <WikiEditorSideSections :root="body?.$el ?? null" :viewport="area?.viewport ?? null" />
    <ScrollArea ref="area" class="min-h-0 flex-1">
      <Stack ref="body" gap="lg" class="@container p-4">
        <Empty v-if="failed === id" :title="t('wiki.frame.missing')" />
        <Stack v-else-if="!type || !definition" gap="sm">
          <Skeleton class="h-8" />
          <Skeleton class="h-24" />
        </Stack>
        <WikiEditorSideAppearance v-else-if="type === 'APPEARANCE'" :key="id" :appearance="id" />
        <WikiEditorForm v-else :key="id" :entry="{ id, type }" :definition="definition" />
      </Stack>
    </ScrollArea>
  </Stack>
</template>

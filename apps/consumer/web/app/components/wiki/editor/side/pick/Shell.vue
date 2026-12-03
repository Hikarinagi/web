<script setup lang="ts">
  import {
    IconButton,
    Inline,
    Listbox,
    ScrollArea,
    SearchInput,
    Spinner,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { X } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import type { PickGroup, PickOption } from '~/features/wiki/editor/pick'

  defineOptions({ name: 'WikiEditorSidePickShell' })

  defineProps<{
    title: string
    subtitle?: string
    placeholder: string
    options: (PickOption | PickGroup)[]
    loading: boolean
  }>()
  const query = defineModel<string>('query', { required: true })
  const emit = defineEmits<{ choose: [value: PickOption['value']] }>()
  defineSlots<{
    option(props: { option: PickOption }): unknown
    default?(): unknown
  }>()
  const { t } = useLocaleText()
  const side = inject(EDITOR_SIDE)!
  const search = useTemplateRef<ComponentPublicInstance>('search')
  const list = useTemplateRef<ComponentPublicInstance>('list')
  const element = (target: ComponentPublicInstance | null, selector: string) =>
    (target?.$el as HTMLElement | undefined)?.querySelector<HTMLElement>(selector) ?? null

  onMounted(() => element(search.value, 'input')?.focus())

  function enter(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown') return
    const listbox = element(list.value, '[role="listbox"]')
    if (!listbox) return
    event.preventDefault()
    listbox.focus()
  }

  function choose(value: string | number | (string | number)[] | null | undefined) {
    if (value === null || value === undefined || Array.isArray(value)) return
    emit('choose', value as PickOption['value'])
  }
</script>

<template>
  <Stack gap="none" class="h-full min-h-0" @keydown.esc.stop="side.back()">
    <Inline
      gap="xs"
      align="center"
      :wrap="false"
      class="h-14 shrink-0 border-b border-line ps-3 pe-2"
    >
      <Stack gap="none" class="min-w-0 flex-1 ps-1">
        <Text size="sm" weight="semibold" truncate>{{ title }}</Text>
        <Text v-if="subtitle" size="xs" tone="muted" lang="ja" truncate>{{ subtitle }}</Text>
      </Stack>
      <IconButton
        :label="t('wiki.frame.close')"
        variant="ghost"
        tone="neutral"
        size="sm"
        @click="side.stack.value.length ? side.back() : side.close()"
      >
        <X />
      </IconButton>
    </Inline>
    <Stack gap="sm" class="shrink-0 px-4 pt-4 pb-2">
      <SearchInput
        ref="search"
        v-model="query"
        :placeholder="placeholder"
        :aria-label="placeholder"
        lang="ja"
        @keydown="enter"
      />
      <slot />
    </Stack>
    <ScrollArea class="min-h-0 flex-1">
      <Stack gap="sm" class="px-2 pb-4">
        <Inline v-if="loading && !options.length" gap="sm" align="center" class="px-2 py-3">
          <Spinner size="sm" />
          <Text size="sm" tone="muted">{{ t('wiki.frame.loading') }}</Text>
        </Inline>
        <Listbox
          v-if="options.length"
          ref="list"
          :model-value="null"
          :options="options"
          variant="bare"
          :padded="false"
          max-height="none"
          :aria-label="title"
          @update:model-value="choose"
        >
          <template #option="{ option }">
            <slot name="option" :option="option" />
          </template>
          <template #trailing />
        </Listbox>
      </Stack>
    </ScrollArea>
  </Stack>
</template>

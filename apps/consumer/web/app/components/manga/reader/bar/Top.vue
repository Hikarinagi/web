<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, Flex, Heading, IconButton, Stack } from '@hina-ui/vue'
  import {
    ArrowLeft,
    Columns2,
    Ellipsis,
    Link2,
    List,
    Maximize,
    Minimize,
    Settings2,
    SquareSplitHorizontal,
  } from '@lucide/vue'
  import type { useShelf } from '~/features/shelf/useShelf'

  defineOptions({ name: 'MangaReaderBarTop' })

  defineProps<{
    title: string
    heading: string
    narrow: boolean
    dark: boolean
    paged: boolean
    double: boolean
    fullscreen: boolean
    shelf: ReturnType<typeof useShelf>
  }>()
  const emit = defineEmits<{
    back: []
    directory: []
    toggleDouble: []
    adjust: []
    settings: [event: Event]
    fullscreen: []
    copyLink: []
  }>()

  const { t } = useLocaleText()
  const titleElement = useTemplateRef<InstanceType<typeof Heading>>('titleElement')
  const titleClipped = useOverflowing(titleElement)
  const bar = useTemplateRef<InstanceType<typeof Flex>>('bar')

  defineExpose({
    settingsButton: () =>
      (bar.value?.$el as HTMLElement | undefined)?.querySelector<HTMLElement>(
        '[data-tour="settings"]',
      ) ?? null,
  })
</script>

<template>
  <Flex
    ref="bar"
    align="center"
    gap="xs"
    :wrap="false"
    class="min-h-14 border-b border-line bg-veil px-3 pt-[env(safe-area-inset-top)] backdrop-blur-(--hn-blur-scrim)"
  >
    <IconButton
      :label="t('manga.reader.back')"
      variant="ghost"
      tone="neutral"
      @click="emit('back')"
    >
      <ArrowLeft />
    </IconButton>
    <Stack gap="none" class="min-w-0 flex-1">
      <Heading
        ref="titleElement"
        v-tooltip="titleClipped ? title : null"
        :level="1"
        size="sm"
        weight="semibold"
        truncate
      >
        {{ title }}
      </Heading>
      <TruncatedText :text="heading" size="sm" tone="muted" />
    </Stack>
    <ShelfToggle :shelf="shelf" />
    <DropdownMenu
      v-if="narrow"
      :label="t('common.more')"
      align="end"
      :class="dark ? 'dark' : undefined"
    >
      <IconButton
        :label="t('common.more')"
        :tooltip="false"
        variant="ghost"
        tone="neutral"
        aria-haspopup="menu"
      >
        <Ellipsis />
      </IconButton>
      <template #content>
        <DropdownMenuItem @select="emit('copyLink')">
          <template #icon><Link2 /></template>
          {{ t('manga.reader.copyLink') }}
        </DropdownMenuItem>
      </template>
    </DropdownMenu>
    <template v-else>
      <IconButton
        :label="t('common.toc')"
        variant="ghost"
        tone="neutral"
        @click="emit('directory')"
      >
        <List />
      </IconButton>
      <IconButton
        v-if="paged && double"
        :label="t('manga.reader.adjust')"
        variant="ghost"
        tone="neutral"
        @click="emit('adjust')"
      >
        <SquareSplitHorizontal />
      </IconButton>
      <IconButton
        v-if="paged"
        :label="double ? t('manga.reader.singleView') : t('manga.reader.doubleView')"
        variant="ghost"
        tone="neutral"
        :aria-pressed="double"
        :class="double ? 'text-accent-text' : undefined"
        @click="emit('toggleDouble')"
      >
        <Columns2 />
      </IconButton>
      <IconButton
        :label="t('common.reader.settings')"
        data-tour="settings"
        variant="ghost"
        tone="neutral"
        @click="(event: MouseEvent) => emit('settings', event)"
      >
        <Settings2 />
      </IconButton>
      <IconButton
        :label="fullscreen ? t('common.reader.exitFullscreen') : t('common.reader.fullscreen')"
        variant="ghost"
        tone="neutral"
        @click="emit('fullscreen')"
      >
        <Minimize v-if="fullscreen" />
        <Maximize v-else />
      </IconButton>
    </template>
  </Flex>
</template>

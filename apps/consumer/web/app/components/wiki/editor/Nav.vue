<script setup lang="ts">
  import {
    AspectRatio,
    Heading,
    Inline,
    Link,
    NavLink,
    ScrollArea,
    Stack,
    Tag,
    Text,
    Tooltip,
  } from '@hina-ui/vue'
  import {
    BookCopy,
    Clapperboard,
    Disc3,
    FileText,
    History,
    Images,
    Library,
    Link2,
    Share2,
    Users,
  } from '@lucide/vue'
  import type { Component } from 'vue'
  import { NuxtLink } from '#components'
  import type { EditableEntry, ValueDraft } from '~/features/wiki/editor/draft'
  import type { EditorPart, PartKey } from '~/features/wiki/editor/parts'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiEditorNav' })

  const props = defineProps<{
    entry: EditableEntry
    type: string
    owner: ValueDraft['target']
    image: ValueDraft['media']
    parts: readonly EditorPart[]
    current: PartKey
    changes: Record<string, number>
    totals: Partial<Record<PartKey, number>>
    rail?: boolean
  }>()
  const { t } = useLocaleText()
  const route = useRoute()
  const ICONS: Record<PartKey, Component> = {
    basic: FileText,
    releases: Disc3,
    cast: Users,
    credits: Clapperboard,
    relations: Link2,
    images: Images,
    volumes: Library,
    sets: BookCopy,
    history: History,
    refs: Share2,
  }
  const portrait = computed(() => props.entry.type === 'GAME' || props.entry.type === 'SERIES')
  const title = computed(() => props.entry.label || t('wiki.check.untitled'))
  const to = (part: PartKey) => {
    const { side: _side, focus: _focus, q: _q, ...query } = route.query
    const base = `/entries/${props.entry.id}/edit`
    return { path: part === props.parts[0]?.key ? base : `${base}/${part}`, query }
  }
</script>

<template>
  <Stack gap="none" class="h-full min-h-0">
    <Stack v-if="!rail" gap="sm" class="shrink-0 border-b border-line px-4.5 py-3">
      <Inline gap="sm" align="start" :wrap="false" class="min-w-0">
        <AspectRatio
          :ratio="portrait ? 3 / 4 : 1"
          class="w-12 shrink-0 overflow-hidden rounded-md bg-inset"
        >
          <HikariImage
            v-if="image"
            :src="image"
            alt=""
            preset="small"
            class="size-full"
            image-class="size-full object-cover"
          />
        </AspectRatio>
        <Stack gap="none" class="min-w-0 flex-1">
          <Text size="xs" tone="muted" truncate>{{ t('wiki.frame.edit', { type }) }}</Text>
          <Link
            v-if="owner"
            :as="NuxtLink"
            :to="`/entries/${owner.id}/edit/cast`"
            tone="neutral"
            lang="ja"
            class="min-w-0 truncate text-xs"
          >
            {{ owner.label }}
          </Link>
          <Heading :level="2" size="xs" lang="ja" class="line-clamp-3 break-words">
            {{ title }}
          </Heading>
        </Stack>
      </Inline>
      <Inline gap="xs" align="center" :wrap="false">
        <slot name="actions" />
      </Inline>
    </Stack>
    <Stack v-else gap="none" align="center" class="shrink-0 border-b border-line py-2">
      <AspectRatio
        :ratio="portrait ? 3 / 4 : 1"
        class="w-8 shrink-0 overflow-hidden rounded-sm bg-inset"
      >
        <HikariImage
          v-if="image"
          :src="image"
          alt=""
          preset="small"
          class="size-full"
          image-class="size-full object-cover"
        />
      </AspectRatio>
    </Stack>
    <ScrollArea class="min-h-0 flex-1">
      <Stack
        as="nav"
        :aria-label="t('wiki.frame.parts')"
        gap="none"
        :class="cn('p-2', rail && 'items-center px-1')"
      >
        <Tooltip
          v-for="part in parts"
          :key="part.key"
          :disabled="!rail"
          :content="t(`wiki.part.${part.label}`)"
          side="right"
        >
          <NavLink
            :as="NuxtLink"
            :to="to(part.key)"
            :label="t(`wiki.part.${part.label}`)"
            :active="part.key === current"
            :class="cn(rail && 'justify-center px-0')"
          >
            <template #icon><component :is="ICONS[part.key]" /></template>
            <Inline v-if="!rail" gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
              <Text as="span" size="sm" truncate class="min-w-0 flex-1">
                {{ t(`wiki.part.${part.label}`) }}
              </Text>
              <Text v-if="totals[part.key]" as="span" size="xs" tone="faint" class="tabular-nums">
                {{ totals[part.key] }}
              </Text>
              <Tag
                v-if="changes[part.key]"
                tone="accent"
                variant="soft"
                size="sm"
                pill
                class="shrink-0"
              >
                {{ t('wiki.frame.changes', { count: changes[part.key] }) }}
              </Tag>
            </Inline>
          </NavLink>
        </Tooltip>
      </Stack>
    </ScrollArea>
  </Stack>
</template>

<script setup lang="ts">
  import {
    Button,
    DropdownMenu,
    DropdownMenuItem,
    IconButton,
    Inline,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { BookPlus, BookX, EllipsisVertical, Info, Play } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { useShelfChange } from '~/features/shelf/useShelfChange'
  import type { ShelfWork } from '~/features/shelf/work'

  defineOptions({ name: 'SpaceTabsBookshelfHistoryRow' })
  const props = defineProps<{ work: ShelfWork; time: string }>()
  const emit = defineEmits<{ changed: [] }>()

  const { t } = useLocaleText()
  const { pending, add, forget } = useShelfChange(
    () => props.work,
    () => emit('changed'),
  )
</script>

<template>
  <Inline gap="md" align="center" :wrap="false" class="border-b border-line py-3 last:border-b-0">
    <Text size="xs" tone="faint" class="w-16 shrink-0 tabular-nums max-sm:hidden">{{ time }}</Text>
    <NuxtLink :to="work.to" class="shrink-0">
      <HikariImage
        :src="work.cover"
        :alt="work.title"
        class="h-16 w-11.5 rounded bg-inset"
        image-class="size-full object-cover"
        :processing="{ width: 92, height: 128, fit: 'cover', quality: 80 }"
      />
    </NuxtLink>
    <Stack gap="none" class="min-w-0 flex-1 gap-0.5">
      <NuxtLink
        :to="work.to"
        class="truncate text-sm font-medium transition-colors hover:text-accent-text"
      >
        {{ work.title }}
      </NuxtLink>
      <Inline gap="sm" :wrap="false" class="min-w-0">
        <Text size="xs" tone="muted" truncate>{{ work.place }}</Text>
        <Text size="xs" tone="faint" class="shrink-0">{{ work.detail }}</Text>
        <Text size="xs" tone="faint" class="shrink-0 sm:hidden">{{ time }}</Text>
      </Inline>
    </Stack>
    <Inline gap="xs" align="center" :wrap="false" class="shrink-0">
      <Button
        v-if="!work.onShelf"
        size="sm"
        variant="soft"
        tone="neutral"
        :loading="pending"
        class="max-sm:hidden"
        @click="add"
      >
        <template #icon><BookPlus /></template>
        {{ t('shelf.add') }}
      </Button>
      <IconButton
        v-if="work.read"
        :as="NuxtLink"
        :to="work.read"
        :target="work.kind === 'novel' ? '_blank' : undefined"
        :label="t('common.continueReading')"
        size="sm"
        variant="outline"
        tone="neutral"
      >
        <Play />
      </IconButton>
      <DropdownMenu :label="t('common.moreActions')" align="end" class="w-44">
        <IconButton :label="t('common.moreActions')" size="sm" variant="ghost" tone="neutral">
          <EllipsisVertical />
        </IconButton>
        <template #content>
          <DropdownMenuItem v-if="!work.onShelf" class="sm:hidden" @select="add">
            <template #icon><BookPlus /></template>
            {{ t('shelf.add') }}
          </DropdownMenuItem>
          <DropdownMenuItem @select="navigateTo(work.to)">
            <template #icon><Info /></template>
            {{ t('space.bookshelf.details') }}
          </DropdownMenuItem>
          <DropdownMenuItem @select="forget">
            <template #icon><BookX /></template>
            {{ t('space.bookshelf.forget') }}
          </DropdownMenuItem>
        </template>
      </DropdownMenu>
    </Inline>
  </Inline>
</template>

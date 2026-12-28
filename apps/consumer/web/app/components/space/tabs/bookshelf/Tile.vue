<script setup lang="ts">
  import { Card, Center, Inline, Progress, Stack, Text } from '@hina-ui/vue'
  import { Play } from '@lucide/vue'
  import type { ShelfWork } from '~/features/shelf/work'

  defineOptions({ name: 'SpaceTabsBookshelfTile' })
  defineProps<{ work: ShelfWork }>()
  defineEmits<{ changed: [] }>()

  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="none" class="group/tile relative min-w-0 gap-2">
    <NuxtLink
      :to="work.read ?? work.to"
      :target="work.read && work.kind === 'novel' ? '_blank' : undefined"
      :aria-label="t('space.bookshelf.entry', { title: work.title, place: work.place })"
      class="rounded-xl hn-focus-ring"
    >
      <Card
        :padded="false"
        :class="
          cn(
            'relative overflow-hidden bg-subtle shadow-none',
            work.kind === 'manga' ? 'aspect-2/3' : 'aspect-7/10',
          )
        "
      >
        <HikariImage
          :src="work.cover"
          :alt="work.title"
          class="size-full"
          image-class="size-full object-cover object-top"
          :processing="{ width: 320, quality: 82 }"
        />
        <Center
          v-if="work.read"
          aria-hidden="true"
          class="absolute inset-0 bg-neutral-1000/40 opacity-0 transition-opacity duration-150 group-hover/tile:opacity-100 max-md:hidden"
        >
          <Center class="size-11 rounded-full bg-accent text-accent-on">
            <Play class="size-5 fill-current" />
          </Center>
        </Center>
        <Progress
          v-if="work.started"
          :value="work.percent"
          size="sm"
          :aria-label="t('common.readingProgress')"
          class="absolute inset-x-0 bottom-0 rounded-none"
        />
      </Card>
    </NuxtLink>
    <Inline gap="none" align="start" :wrap="false" class="min-w-0">
      <Stack gap="none" class="min-w-0 flex-1 gap-0.5">
        <NuxtLink
          :to="work.to"
          class="truncate text-sm font-medium transition-colors hover:text-accent-text"
        >
          {{ work.title }}
        </NuxtLink>
        <Text size="xs" tone="muted" truncate>{{ work.place }}</Text>
      </Stack>
      <SpaceTabsBookshelfTileMenu
        :work="work"
        class="-me-1.5 shrink-0"
        @changed="$emit('changed')"
      />
    </Inline>
  </Stack>
</template>

<script setup lang="ts">
  import { Button, Card, Heading, Inline, ScrollArea, Stack, Text } from '@hina-ui/vue'
  import { useShelfChange } from '~/features/shelf/useShelfChange'
  import type { ShelfWork } from '~/features/shelf/work'

  defineOptions({ name: 'SpaceTabsBookshelfLoose' })
  defineProps<{ works: ShelfWork[] }>()
  const emit = defineEmits<{ changed: [id: number] }>()

  const { t } = useLocaleText()
  const picked = ref<ShelfWork>()
  const { pending, add } = useShelfChange(
    () => picked.value!,
    () => emit('changed', picked.value!.id),
  )

  function pick(work: ShelfWork) {
    picked.value = work
    void add()
  }
</script>

<template>
  <Card data-density="compact">
    <Stack gap="sm">
      <Heading :level="3" size="sm">{{ t('space.bookshelf.loose') }}</Heading>
      <ScrollArea direction="horizontal">
        <Inline gap="lg" align="stretch" :wrap="false">
          <Inline
            v-for="work in works"
            :key="work.id"
            gap="sm"
            align="stretch"
            :wrap="false"
            class="w-60 shrink-0 md:w-0 md:min-w-0 md:flex-1"
          >
            <NuxtLink
              :to="work.read ?? work.to"
              :target="work.kind === 'novel' ? '_blank' : undefined"
              :aria-label="t('space.bookshelf.entry', { title: work.title, place: work.place })"
              class="shrink-0"
            >
              <HikariImage
                :src="work.cover"
                :alt="work.title"
                class="h-24 w-17 rounded-lg bg-inset"
                image-class="size-full object-cover"
                :processing="{ width: 136, height: 192, fit: 'cover', quality: 80 }"
              />
            </NuxtLink>
            <Stack gap="xs" align="start" class="min-w-0 flex-1">
              <NuxtLink
                :to="work.to"
                class="max-w-full truncate text-sm font-medium transition-colors hover:text-accent-text"
              >
                {{ work.title }}
              </NuxtLink>
              <Text size="xs" tone="muted" truncate class="max-w-full">{{ work.place }}</Text>
              <Button
                size="sm"
                variant="outline"
                tone="neutral"
                class="mt-auto"
                :loading="pending && picked?.id === work.id"
                @click="pick(work)"
              >
                {{ t('shelf.add') }}
              </Button>
            </Stack>
          </Inline>
        </Inline>
      </ScrollArea>
    </Stack>
  </Card>
</template>

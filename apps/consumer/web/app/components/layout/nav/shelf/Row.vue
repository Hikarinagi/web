<script setup lang="ts">
  import { Inline, Progress, Stack, Text } from '@hina-ui/vue'
  import type { ShelfEntry } from '~/features/shelf/entry'

  defineOptions({ name: 'LayoutNavShelfRow' })
  defineProps<{ entry: ShelfEntry }>()

  const { t } = useLocaleText()
</script>

<template>
  <HikariImage
    :src="entry.cover"
    alt=""
    :ratio="2 / 3"
    :processing="{ width: 120, quality: 82, fit: 'cover' }"
    class="w-11 shrink-0 overflow-hidden rounded-md bg-inset"
    image-class="object-cover object-top"
  />
  <Stack gap="xs" class="min-w-0 flex-1">
    <Text size="sm" weight="medium" truncate>{{ entry.title }}</Text>
    <Inline gap="sm" align="center" justify="between" :wrap="false" class="min-w-0">
      <Text size="xs" tone="muted" truncate class="font-normal tabular-nums">
        {{ entry.position }}
      </Text>
      <Text size="xs" tone="faint" class="shrink-0 font-normal tabular-nums">{{ entry.note }}</Text>
    </Inline>
    <Progress :value="entry.percent" size="sm" :aria-label="t('common.readingProgress')" />
  </Stack>
</template>

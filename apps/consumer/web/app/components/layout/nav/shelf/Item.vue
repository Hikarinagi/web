<script setup lang="ts">
  import { Flex, NavigationMenuLink, Stack, Text } from '@hina-ui/vue'
  import { ChevronRight } from '@lucide/vue'
  import type { BookshelfShelfKey } from '~/features/space/space'
  import { useShelfItem } from '~/features/shelf/useShelfItem'

  defineOptions({ name: 'LayoutNavShelfItem' })
  const props = defineProps<{ kind: BookshelfShelfKey; placement: 'panel' | 'sidebar' }>()

  const { t } = useLocaleText()
  const { to, active, note, entries } = useShelfItem(props.kind)
  const latest = entries[0]
</script>

<template>
  <Stack
    v-if="placement === 'panel'"
    gap="none"
    :class="cn('rounded-xl contain-inline-size', active ? 'bg-accent-soft' : 'bg-subtle')"
  >
    <NavigationMenuLink as-child :active="active" class="rounded-xl px-3">
      <NuxtLink :to="to">
        <Text weight="semibold" :class="active ? 'text-accent-text' : 'text-fg'">
          {{ t('common.shelf') }}
        </Text>
        <Text size="xs" tone="muted" truncate class="min-w-0 flex-1 font-normal">{{ note }}</Text>
        <ChevronRight class="text-faint" />
      </NuxtLink>
    </NavigationMenuLink>
    <Flex v-if="entries.length" class="px-1 pb-1">
      <NavigationMenuLink
        v-for="entry in entries"
        :key="entry.id"
        as-child
        class="min-w-0 flex-1 basis-0 gap-3 rounded-lg p-2"
      >
        <NuxtLink :to="entry.to"><LayoutNavShelfRow :entry="entry" /></NuxtLink>
      </NavigationMenuLink>
    </Flex>
  </Stack>

  <Stack v-else gap="sm">
    <NuxtLink
      :to="to"
      :aria-current="active ? 'page' : undefined"
      class="group flex hn-interactive items-center justify-between gap-2 rounded-md"
    >
      <Text
        size="sm"
        :class="active ? 'font-medium text-accent-text' : 'text-muted group-hover:text-fg'"
      >
        {{ t('common.shelf') }}
      </Text>
      <Text size="xs" tone="faint" truncate>{{ note }}</Text>
    </NuxtLink>
    <NuxtLink
      v-if="latest"
      :to="latest.to"
      class="flex hn-interactive items-center gap-3 rounded-lg"
    >
      <LayoutNavShelfRow :entry="latest" />
    </NuxtLink>
  </Stack>
</template>

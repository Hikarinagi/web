<script setup lang="ts">
  import {
    Button,
    Center,
    Checkbox,
    IconButton,
    Inline,
    Stack,
    Tag,
    Text,
    Time,
  } from '@hina-ui/vue'
  import { Eye, GitCompare } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { BackendEntryHistory } from '~/features/entry/contract'
  import { changeLines, shownEntries } from '~/features/wiki/changes'

  defineOptions({ name: 'EntryHistoryRow' })
  const props = defineProps<{
    row: BackendEntryHistory['items'][number]
    to: string
    snapshots: boolean
    selected: boolean
  }>()
  defineEmits<{ toggle: [on: boolean] }>()
  const { t } = useLocaleText()

  const lines = computed(() =>
    changeLines(props.row).map(line =>
      line.entry ? t('wiki.history.line', { entry: line.entry, text: line.text }) : line.text,
    ),
  )
  const parts = computed(() => shownEntries(props.row.entries))
  const rest = computed(
    () => Math.max(props.row.entry_count, parts.value.length) - Math.min(parts.value.length, 3),
  )
  const link = computed(() => {
    const { revision, previous } = props.row
    if (revision === null) return null
    if (props.snapshots)
      return { to: `${props.to}/revisions/${revision}`, label: t('wiki.history.view'), icon: Eye }
    if (previous === null) return null
    return {
      to: `${props.to}/revisions/compare?from=${previous}&to=${revision}`,
      label: t('wiki.history.diff'),
      icon: GitCompare,
    }
  })
</script>

<template>
  <Inline :wrap="false" align="start" gap="md" class="px-4 py-5 sm:px-5">
    <Center class="h-6 w-5 shrink-0">
      <Checkbox
        v-if="row.revision !== null"
        :model-value="selected"
        :aria-label="t('wiki.history.pick')"
        @update:model-value="value => $emit('toggle', value === true)"
      />
    </Center>
    <Stack gap="sm" class="min-w-0 flex-1">
      <Stack gap="xs">
        <Inline gap="sm" align="start" :wrap="false">
          <Stack gap="none" class="min-w-0">
            <Text
              v-for="(line, index) in lines"
              :key="index"
              weight="medium"
              lang="ja"
              :tone="row.reverted_at ? 'muted' : undefined"
              :class="row.reverted_at ? 'line-through' : undefined"
            >
              {{ line }}
            </Text>
          </Stack>
          <Tag v-if="row.reverted_at" tone="neutral" size="sm" class="shrink-0">
            {{ t('wiki.history.reverted') }}
          </Tag>
        </Inline>
        <Text v-if="row.note" size="sm" tone="muted">
          {{ t('wiki.history.note', { note: row.note }) }}
        </Text>
      </Stack>
      <Inline gap="none" align="center" class="gap-x-4 gap-y-2 text-sm text-muted">
        <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
          <Avatar :user="row.editor" size="sm" />
          <UserName :user="row.editor" />
        </Inline>
        <Time :value="row.created_at" format="time" class="tabular-nums" />
        <Inline v-if="parts.length" gap="none" align="center" class="min-w-0 gap-x-1.5 gap-y-2">
          <Tag
            v-for="entry in parts.slice(0, 3)"
            :key="entry.id"
            tone="neutral"
            size="sm"
            class="max-w-full"
          >
            <Text as="span" size="inherit" lang="ja" truncate>{{ entry.label }}</Text>
          </Tag>
          <Text v-if="rest > 0" as="span" size="sm" tone="muted">
            {{ t('wiki.history.more', { count: rest }) }}
          </Text>
        </Inline>
      </Inline>
    </Stack>
    <template v-if="link">
      <Button
        :as="NuxtLink"
        :to="link.to"
        variant="ghost"
        tone="neutral"
        size="sm"
        class="hidden self-center sm:inline-flex"
      >
        <template #icon><component :is="link.icon" /></template>
        {{ link.label }}
      </Button>
      <IconButton
        :as="NuxtLink"
        :to="link.to"
        :label="link.label"
        variant="ghost"
        tone="neutral"
        size="sm"
        class="self-center sm:hidden"
      >
        <component :is="link.icon" />
      </IconButton>
    </template>
  </Inline>
</template>

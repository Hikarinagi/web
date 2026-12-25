<script setup lang="ts">
  import { Checkbox, Inline, Stack, Tag, Text } from '@hina-ui/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import { NuxtLink } from '#components'
  import { revisionTime } from '~/features/entry/time'
  import { changeTitle } from '~/features/wiki/change-title'
  import { changeLines, type WikiChange } from '~/features/wiki/changes'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiChangesItem' })

  const props = defineProps<{
    change:
      | WikiChange
      | ApiData<'/api/v3/wiki/changes' | '/api/v3/user/me/wiki/edits', 'get'>['items'][number]
    to: string
    active?: boolean
    selectable?: boolean
  }>()
  const selected = defineModel<boolean>('selected', { default: false })
  const { t } = useLocaleText()

  const title = computed(() => changeTitle(props.change))
  const withdrawn = computed(() => ('withdrawn' in props.change ? props.change.withdrawn : 0))
  const opinion = computed(() => ('opinion' in props.change ? props.change.opinion : null))
  const summary = computed(
    () =>
      props.change.note ??
      changeLines(props.change)
        .map(line =>
          line.entry ? t('wiki.history.line', { entry: line.entry, text: line.text }) : line.text,
        )
        .join(t('common.clauseSeparator')),
  )
</script>

<template>
  <Inline
    gap="sm"
    align="start"
    :wrap="false"
    :class="
      cn(
        'border-b border-line px-4 py-3 transition-colors duration-(--hn-duration-fast)',
        active ? 'bg-accent-soft' : 'hover:bg-subtle',
      )
    "
  >
    <Checkbox v-if="selectable" v-model="selected" :aria-label="title" class="mt-0.5" />
    <Stack :as="NuxtLink" :to="to" gap="xs" class="min-w-0 flex-1">
      <Inline gap="sm" align="center" justify="between" :wrap="false" class="min-w-0">
        <Inline gap="xs" align="center" :wrap="false" class="min-w-0">
          <Avatar :user="change.editor" size="sm" />
          <UserName :user="change.editor" class="text-xs" />
        </Inline>
        <Inline gap="sm" align="center" :wrap="false" class="shrink-0">
          <Text v-if="change.patrolled_at" as="span" size="xs" tone="success">
            {{ t('wiki.history.patrolled') }}
          </Text>
          <Text v-if="change.reverted_at" as="span" size="xs" tone="muted">
            {{ t('wiki.history.reverted') }}
          </Text>
          <Text as="span" size="xs" tone="muted">{{ revisionTime(change.created_at) }}</Text>
        </Inline>
      </Inline>
      <Text size="sm" lang="ja" truncate>{{ title }}</Text>
      <Text size="xs" tone="muted" class="line-clamp-2">{{ summary }}</Text>
      <WikiChangesOpinion v-if="opinion" :opinion="opinion" brief />
      <Tag v-if="withdrawn" tone="warning" class="self-start">
        {{ t('wiki.changes.withdrawn', { count: withdrawn }) }}
      </Tag>
    </Stack>
  </Inline>
</template>

<script setup lang="ts">
  import { Button, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { revisionTime } from '~/features/entry/time'
  import { changeLines, shownEntries, type WikiChange } from '~/features/wiki/changes'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiEditorSideHistoryRow' })

  const props = defineProps<{ change: WikiChange }>()
  const editor = inject(ENTRY_EDITOR)!
  const side = inject(EDITOR_SIDE, null)
  const { t } = useLocaleText()
  const detail = computed(() => `/create/wiki/changes/${props.change.id}`)
  const members = computed(() => new Set(editor.members.value.map(member => member.id)))
  const parts = computed(() => {
    const rank = (id: number) => (id === editor.root ? 0 : members.value.has(id) ? 1 : 2)
    return shownEntries(props.change.entries)
      .sort((a, b) => rank(a.id) - rank(b.id))
      .slice(0, 4)
  })
  const rest = computed(
    () => Math.max(props.change.entry_count, props.change.entries.length) - parts.value.length,
  )
  const lines = computed(() => changeLines(props.change).slice(0, 3))
  const undoable = computed(() => !props.change.reverted_at && !props.change.batch?.imported)
</script>

<template>
  <Stack gap="xs" class="group/history min-w-0 border-b border-line py-3 last:border-b-0">
    <Inline gap="sm" align="center" justify="between" :wrap="false" class="min-w-0">
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0">
        <Avatar :user="change.editor" size="sm" />
        <UserName :user="change.editor" class="text-xs" />
      </Inline>
      <Inline gap="sm" align="center" :wrap="false" class="shrink-0">
        <Link
          v-if="undoable"
          :as="NuxtLink"
          :to="`${detail}?panel=undo`"
          class="text-xs opacity-0 hn-transition group-focus-within/history:opacity-100 group-hover/history:opacity-100 max-md:opacity-100"
        >
          {{ t('wiki.history.undo') }}
        </Link>
        <Text v-if="change.reverted_at" as="span" size="xs" tone="muted">
          {{ t('wiki.history.reverted') }}
        </Text>
        <Text v-else-if="change.patrolled_at" as="span" size="xs" tone="success">
          {{ t('wiki.history.patrolled') }}
        </Text>
        <Link :as="NuxtLink" :to="detail" tone="neutral" class="text-xs text-muted">
          {{ revisionTime(change.created_at) }}
        </Link>
      </Inline>
    </Inline>
    <Inline gap="xs" align="center" class="min-w-0">
      <template v-for="part in parts" :key="part.id">
        <Inline
          v-if="part.id === editor.root"
          as="span"
          gap="xs"
          align="center"
          :wrap="false"
          class="max-w-full min-w-0"
        >
          <Text as="span" size="xs" tone="muted" class="shrink-0">
            {{ editor.definitions.value.get(part.type)?.label }}
          </Text>
          <Text as="span" size="sm" lang="ja" truncate>{{ part.label }}</Text>
        </Inline>
        <Button
          v-else-if="members.has(part.id)"
          variant="link"
          size="sm"
          class="max-w-full"
          @click="side?.open(part.id)"
        >
          <Text as="span" size="xs" tone="muted" class="shrink-0">
            {{ editor.definitions.value.get(part.type)?.label }}
          </Text>
          <Text as="span" size="sm" lang="ja" truncate>{{ part.label }}</Text>
        </Button>
        <Link v-else :as="NuxtLink" :to="`/entries/${part.id}/edit`" class="max-w-full min-w-0">
          <Inline as="span" gap="xs" align="center" :wrap="false" class="min-w-0">
            <Text as="span" size="xs" tone="muted" class="shrink-0">
              {{ editor.definitions.value.get(part.type)?.label }}
            </Text>
            <Text as="span" size="sm" lang="ja" truncate>{{ part.label }}</Text>
          </Inline>
        </Link>
      </template>
      <Text v-if="rest > 0" as="span" size="xs" tone="muted">
        {{ t('wiki.history.more', { count: rest }) }}
      </Text>
    </Inline>
    <Stack gap="none" :class="cn('min-w-0', change.reverted_at && 'line-through')">
      <Text
        v-for="(line, index) in lines"
        :key="index"
        size="xs"
        tone="muted"
        lang="ja"
        class="line-clamp-2"
      >
        {{
          line.entry ? t('wiki.history.line', { entry: line.entry, text: line.text }) : line.text
        }}
      </Text>
    </Stack>
    <Text v-if="change.note" size="xs" class="line-clamp-2">
      {{ t('wiki.history.note', { note: change.note }) }}
    </Text>
  </Stack>
</template>

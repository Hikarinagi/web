<script setup lang="ts">
  import { Checkbox, Inline, Link, Stack, Tag, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { revisionTime } from '~/features/entry/time'
  import { changeLines, type WikiChange } from '~/features/wiki/changes'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiHistoryRow' })

  const props = defineProps<{ change: WikiChange; entry: number }>()
  const selected = defineModel<boolean>('selected', { default: false })
  const { t } = useLocaleText()

  const part = computed(() => props.change.entries.find(item => item.id === props.entry))
  const reverted = computed(() => !!(props.change.reverted_at || part.value?.reverted_at))
  const lines = computed(() =>
    changeLines(props.change).map(line =>
      line.entry ? t('wiki.history.line', { entry: line.entry, text: line.text }) : line.text,
    ),
  )
</script>

<template>
  <Inline gap="md" align="start" :wrap="false" class="px-(--hn-panel-p) py-3">
    <Stack gap="xs" class="min-w-0 flex-1">
      <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
        <Avatar :user="change.editor" size="sm" />
        <UserName :user="change.editor" class="text-sm" />
        <Text as="span" size="sm" tone="muted" class="shrink-0">
          {{ revisionTime(change.created_at) }}
        </Text>
        <Tag v-if="reverted" size="sm" tone="neutral">{{ t('wiki.history.reverted') }}</Tag>
        <Tag v-else-if="change.patrolled_at" size="sm" tone="success">
          {{ t('wiki.history.patrolled') }}
        </Tag>
      </Inline>
      <Text v-if="change.note" size="sm">{{ t('wiki.history.note', { note: change.note }) }}</Text>
      <Inline gap="sm" align="start" :wrap="false" class="min-w-0">
        <Checkbox
          v-if="part?.revision"
          v-model="selected"
          :aria-label="t('wiki.history.pick')"
          class="mt-0.5"
        />
        <Stack gap="none" class="min-w-0">
          <component
            :is="part?.revision ? Link : Text"
            v-for="(line, index) in lines"
            :key="index"
            :as="part?.revision ? NuxtLink : 'span'"
            :to="part?.revision ? `/entries/${entry}/history/${part.revision}` : undefined"
            :class="
              cn(
                'min-w-0 text-sm',
                reverted && 'text-muted line-through',
                !part?.revision && 'text-muted',
              )
            "
            lang="ja"
          >
            {{ line }}
          </component>
        </Stack>
      </Inline>
    </Stack>
    <Link :as="NuxtLink" :to="`/create/wiki/changes/${change.id}`" class="shrink-0 text-sm">
      {{ t('wiki.history.detail') }}
    </Link>
  </Inline>
</template>

<script setup lang="ts">
  import { AspectRatio, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import type { WikiSearchItem } from '~/features/wiki/entries'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiWorkLine' })

  const side = inject(EDITOR_SIDE, null)
  const open = (id: number) => (side ? side.push(id) : navigateTo(`/entries/${id}/edit`))
  const { t } = useLocaleText()
  defineProps<{
    work: { id: number; label: string }
    card?: Pick<WikiSearchItem, 'cover' | 'year' | 'makers'> | null
    link?: boolean
    strike?: boolean
  }>()
</script>

<template>
  <Inline gap="md" align="center" :wrap="false" class="min-w-0">
    <AspectRatio :ratio="3 / 4" class="w-10 shrink-0 overflow-hidden rounded-sm bg-inset">
      <HikariImage
        v-if="card?.cover"
        :src="card.cover"
        alt=""
        preset="small"
        class="size-full"
        image-class="size-full object-cover"
      />
    </AspectRatio>
    <Stack gap="none" class="min-w-0">
      <Link
        v-if="link"
        as="button"
        type="button"
        lang="ja"
        :class="cn('truncate text-sm', strike && 'line-through')"
        @click="open(work.id)"
      >
        {{ work.label || t('common.untitled') }}
      </Link>
      <Text v-else size="sm" lang="ja" truncate :class="cn(strike && 'line-through')">
        {{ work.label || t('common.untitled') }}
      </Text>
      <Inline v-if="card?.year || card?.makers.length" gap="sm" :wrap="false" class="min-w-0">
        <Text v-if="card.year" size="xs" tone="muted" class="shrink-0 tabular-nums">
          {{ t('time.year', { year: card.year }) }}
        </Text>
        <Text size="xs" tone="muted" lang="ja" truncate>
          {{ card.makers.join(t('common.listSeparator')) }}
        </Text>
      </Inline>
    </Stack>
  </Inline>
</template>

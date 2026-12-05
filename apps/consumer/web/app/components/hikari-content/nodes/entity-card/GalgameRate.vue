<script setup lang="ts">
  import { Inline, Rating, Stack, Text } from '@hina-ui/vue'
  import { GamepadDirectional } from '@lucide/vue'
  import type { EditorNode } from '@hikarinagi/editor-schema'
  import { useContentSummaries } from '../../composables/useContentSummaries'
  import { rateWorkHref } from './links'
  import { rateCardTone } from './tone'

  defineOptions({ name: 'HikariContentNodesEntityCardGalgameRate' })

  const props = defineProps<{ node: EditorNode }>()
  const summaries = useContentSummaries()
  const { t } = useLocaleText()

  const id = computed(() => {
    const v = props.node.attrs?.galgame_rate_id
    return typeof v === 'number' && v > 0 ? v : null
  })
  const summary = computed(() =>
    id.value !== null ? (summaries.value.galgame_rates.get(id.value) ?? null) : null,
  )
  const href = computed(() =>
    summary.value ? rateWorkHref('galgame_rate', summary.value.galgame_id) : null,
  )
  const title = computed(() => summary.value?.galgame_title ?? t('common.untitledWork'))
  const cover = computed(() => summary.value?.galgame_cover ?? null)
  const hasBackdrop = computed(() => !!cover.value)
  const rate = computed(() => summary.value?.rate ?? null)
  const excerpt = computed(() => summary.value?.rate_content || null)
  const isSpoiler = computed(() => summary.value?.is_spoiler ?? false)
  const rater = computed(() => summary.value?.rater ?? null)
  const nsfw = computed(() => summary.value?.galgame_nsfw ?? false)
  const { shouldBlockNsfw } = useNsfwPolicy()
  const blocked = computed(() => shouldBlockNsfw(nsfw.value))
  const tone = computed(() => rateCardTone(hasBackdrop.value))
</script>

<template>
  <HikariContentNodesEntityCardContainer
    v-if="!blocked"
    :id="id"
    type="galgame_rate"
    id-attr="data-galgame-rate-id"
    :href="href"
  >
    <HikariContentNodesEntityCardBackdrop v-if="hasBackdrop" :src="cover ?? undefined" />
    <Inline gap="none" align="center" :wrap="false" class="relative z-1 gap-3.5">
      <HikariImage
        :src="cover"
        :alt="title"
        preset="small"
        class="h-24 w-24 flex-none overflow-hidden rounded-lg bg-(--editor-toolbar-item-hover) shadow-hikari-cover-xs"
        image-class="size-full object-cover"
      >
        <template #empty>
          <HikariContentNodesEntityCardCoverFallback :icon="GamepadDirectional" :size="28" />
        </template>
        <template #error>
          <HikariContentNodesEntityCardCoverFallback :icon="GamepadDirectional" :size="28" />
        </template>
      </HikariImage>
      <Stack gap="none" class="min-w-0 flex-1 gap-1">
        <Inline gap="none" align="center" :wrap="false" class="min-w-0 gap-2">
          <Inline
            v-if="rate !== null"
            gap="none"
            align="center"
            :wrap="false"
            :class="cn('flex-none gap-1 text-base font-bold tabular-nums', tone.title)"
          >
            <Rating :model-value="rate" :max="10" :stars="1" readonly size="sm" />
            {{ rate }}
          </Inline>
          <Text as="span" size="md" truncate :class="cn('min-w-0 font-bold', tone.title)">
            {{ title }}
          </Text>
        </Inline>
        <Inline
          gap="none"
          align="center"
          :wrap="false"
          :class="cn('min-w-0 gap-0.5 text-xs tracking-wide', tone.byline)"
        >
          <UserName v-if="rater" :user="rater" :handle="false" class="min-w-0 shrink truncate" />
          <Text as="span" size="xs" class="shrink-0">
            {{
              rater ? t('hikariContent.card.galgameRateBy') : t('common.entityCard.galgame_rate')
            }}
          </Text>
        </Inline>
        <Text
          v-if="excerpt"
          as="p"
          size="sm"
          :class="
            cn(
              'line-clamp-2 leading-snug',
              tone.excerpt,
              isSpoiler && 'pointer-events-none blur-xs select-none',
            )
          "
        >
          {{ excerpt }}
        </Text>
      </Stack>
    </Inline>
  </HikariContentNodesEntityCardContainer>
</template>

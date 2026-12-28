<script setup lang="ts">
  import { Button as HnButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { Star } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'
  import { useActiveSection } from '~/features/entry/useActiveSection'
  import { usePinned } from '~/features/entry/usePinned'
  import { useGalgameCover } from '~/features/galgame/useCoverVote'

  defineOptions({ name: 'GalgameStickyBar' })
  const props = defineProps<{
    data: GalgamePageData
    title: string
    sections: { id: string; label: string }[]
  }>()

  const { t } = useLocaleText()
  const cover = useGalgameCover(() => props.data.galgame)
  const line = computed(() =>
    [props.data.rate_stats.average?.toFixed(1), props.data.display.brands[0]?.text]
      .filter(Boolean)
      .join(t('common.spaceSeparator')),
  )

  const mounted = useMounted()
  const edge = useTemplateRef<ComponentPublicInstance>('edge')
  const bar = useTemplateRef<ComponentPublicInstance>('bar')
  const pinned = usePinned(edge, bar)
  const { active, go } = useActiveSection(() => props.sections.map(section => section.id))
</script>

<template>
  <Stack ref="edge" gap="none">
    <Stack
      v-if="mounted"
      ref="bar"
      gap="none"
      :inert="!pinned"
      :class="
        cn(
          'fixed inset-x-0 top-(--app-header-height) z-30 hn-scrollbar-safe hidden border-b border-line bg-surface/90 backdrop-blur-md transition-[translate,opacity,visibility] ease-out motion-reduce:transition-none lg:flex',
          pinned
            ? 'visible translate-y-0 opacity-100 duration-200'
            : 'invisible -translate-y-full opacity-0 duration-150',
        )
      "
    >
      <Inline
        gap="lg"
        align="center"
        :wrap="false"
        class="mx-auto h-(--sticky-bar-height) w-full max-w-(--entry-container) px-6"
      >
        <Inline gap="sm" align="center" :wrap="false" class="min-w-0 flex-1">
          <HikariImage
            v-if="cover"
            :src="cover"
            alt=""
            :ratio="5 / 7"
            preset="thumbnail"
            class="w-7 shrink-0 rounded-sm"
          />
          <Stack gap="none" class="min-w-0">
            <Text weight="semibold" truncate>{{ title }}</Text>
            <Inline v-if="line" gap="xs" align="center" :wrap="false">
              <Star
                v-if="data.rate_stats.average !== null"
                class="size-3 fill-current text-warning"
              />
              <Text size="xs" tone="muted" class="tabular-nums">{{ line }}</Text>
            </Inline>
          </Stack>
        </Inline>
        <Inline gap="none" :wrap="false" class="shrink-0">
          <HnButton
            v-for="section in sections"
            :key="section.id"
            variant="ghost"
            :tone="section.id === active ? 'accent' : 'neutral'"
            :aria-current="section.id === active ? 'location' : undefined"
            size="sm"
            @click="go(section.id)"
          >
            {{ section.label }}
          </HnButton>
        </Inline>
        <Inline gap="none" justify="end" :wrap="false" class="min-w-0 flex-1">
          <GalgameStageActions
            compact
            :galgame-id="data.galgame.id"
            :work-title="title"
            :my-rate="data.my_rate"
            :favorited="data.favorite?.favorited ?? false"
            :downloads="data.galgame.download_resource_count"
          />
        </Inline>
      </Inline>
    </Stack>
  </Stack>
</template>

<script setup lang="ts">
  import { Highlight, Inline, Stack, Text } from '@hina-ui/vue'
  import { motion } from 'motion-v'
  import type { FeedScope } from '~/features/feed/feed'
  import { useFeedTabs } from '~/features/feed/useFeedTabs'

  withDefaults(defineProps<{ orientation?: 'horizontal' | 'vertical' }>(), {
    orientation: 'horizontal',
  })
  const emit = defineEmits<{ select: [FeedScope] }>()

  const { tabs, active, select } = useFeedTabs(key => emit('select', key))
  const { t } = useLocaleText()

  const indicatorId = useId()
</script>

<template>
  <Inline
    v-if="orientation === 'horizontal'"
    role="tablist"
    gap="none"
    align="end"
    :wrap="false"
    class="sticky top-(--app-header-height) z-30 h-(--feed-tabs-height) gap-8 bg-surface/72 backdrop-blur-xl backdrop-saturate-200 dark:bg-surface/68"
  >
    <motion.button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      role="tab"
      :aria-selected="active === tab.key"
      class="group relative flex hn-interactive flex-col items-center gap-2 rounded"
      :while-press="{ opacity: 0.7 }"
      @click="select(tab.key)"
    >
      <Text
        as="span"
        size="sm"
        :class="
          cn(
            'transition-colors duration-150',
            active === tab.key ? 'font-bold text-fg' : 'font-medium text-muted group-hover:text-fg',
          )
        "
      >
        {{ t(tab.label) }}
      </Text>
      <Stack gap="none" as="span" class="relative h-0.5 w-6">
        <Highlight
          v-if="active === tab.key"
          :id="indicatorId"
          axis="x"
          class="absolute inset-0 rounded-full bg-accent"
        />
      </Stack>
    </motion.button>
  </Inline>

  <CommunitySideTabs v-else :tabs="tabs" :active="active" @select="select" />
</template>

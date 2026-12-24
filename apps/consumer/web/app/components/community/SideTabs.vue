<script setup lang="ts" generic="T extends string">
  import { Highlight, Stack, Text } from '@hina-ui/vue'
  import { motion } from 'motion-v'
  import type { Component } from 'vue'
  import type { MessageKey } from '~~/i18n/keys'

  defineOptions({ name: 'CommunitySideTabs' })
  defineProps<{
    tabs: readonly { key: T; label: MessageKey; icon: Component }[]
    active: T | null
    label?: string
  }>()
  defineEmits<{ select: [key: T] }>()

  const { t } = useLocaleText()
  const indicatorId = useId()
</script>

<template>
  <Stack role="tablist" aria-orientation="vertical" :aria-label="label" gap="xs">
    <motion.button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      role="tab"
      :aria-selected="active === tab.key"
      :class="
        cn(
          'group hn-state-layer relative flex hn-interactive items-center gap-3 hn-press-none',
          'rounded-lg py-2.5 ps-4 pe-3 transition-colors duration-150',
          '[--hn-state-selected-opacity:0]',
          active === tab.key ? 'text-fg' : 'text-muted',
        )
      "
      :while-press="{ opacity: 0.7 }"
      @click="$emit('select', tab.key)"
    >
      <Highlight
        v-if="active === tab.key"
        :id="indicatorId"
        axis="y"
        class="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full bg-accent"
      />
      <component :is="tab.icon" class="size-4 shrink-0" aria-hidden="true" />
      <Text as="span" size="sm" :class="active === tab.key ? 'font-bold' : 'font-medium'">
        {{ t(tab.label) }}
      </Text>
    </motion.button>
  </Stack>
</template>

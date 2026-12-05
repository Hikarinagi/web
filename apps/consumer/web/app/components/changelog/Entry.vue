<script setup lang="ts">
  import { Inline, Stack, Tag, Text } from '@hina-ui/vue'
  import { formatDatePart } from '~/utils/time-format'
  import type { MessageKey } from '~~/i18n/keys'

  defineOptions({ name: 'ChangelogEntry' })

  defineProps<{
    version: string
    releasedAt: string
    sections: { type: string; items: { scope: string; text: string }[] }[]
  }>()

  type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

  const { t } = useLocaleText()

  const LABELS: Record<string, { text: MessageKey; tone: Tone; solid?: boolean }> = {
    added: { text: 'changelog.section.added', tone: 'success' },
    changed: { text: 'changelog.section.changed', tone: 'info' },
    deprecated: { text: 'changelog.section.deprecated', tone: 'neutral' },
    removed: { text: 'changelog.section.removed', tone: 'danger' },
    fixed: { text: 'changelog.section.fixed', tone: 'warning' },
    security: { text: 'changelog.section.security', tone: 'neutral', solid: true },
  }
</script>

<template>
  <Stack gap="md" class="pb-6">
    <Inline gap="sm" align="baseline">
      <Tag pill class="tabular-nums">{{ version }}</Tag>
      <Text as="span" size="xs" tone="muted">
        {{ formatDatePart(releasedAt, 'date') }}
      </Text>
    </Inline>

    <Stack v-for="section in sections" :key="section.type" gap="xs">
      <Tag
        v-if="LABELS[section.type]"
        :tone="LABELS[section.type]!.tone"
        :variant="LABELS[section.type]!.solid ? 'solid' : 'soft'"
        class="w-fit"
      >
        {{ t(LABELS[section.type]!.text) }}
      </Tag>
      <Stack as="ul" gap="xs">
        <Inline v-for="(item, index) in section.items" :key="index" as="li" gap="sm" align="start">
          <Text as="span" size="sm" weight="medium" tone="muted" class="shrink-0">
            {{ item.scope }}
          </Text>
          <Text as="span" size="sm">{{ item.text }}</Text>
        </Inline>
      </Stack>
    </Stack>
  </Stack>
</template>

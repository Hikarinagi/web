<script setup lang="ts">
  import { Code, Heading, Inline, Section, Stack, Tag, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { methodClass, referenceTagTitle } from '~/features/developer/referenceLabels'
  import { referencePath, type ReferenceVersion } from '~/features/developer/versions'
  import type { ReferenceNavGroup } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperApiGroupList' })
  defineProps<{ group: ReferenceNavGroup; version: ReferenceVersion }>()
  const { t } = useLocaleText()
</script>

<template>
  <Section :id="group.tag">
    <Inline gap="sm" align="center">
      <Heading :level="2" size="lg">{{ referenceTagTitle(group.tag) }}</Heading>
      <Text as="span" size="sm" tone="muted" class="tabular-nums">
        {{ group.operations.length }}
      </Text>
      <Tag v-if="group.auth === 'user'" tone="neutral" size="sm">
        {{ t('common.requiresUserAuth') }}
      </Tag>
    </Inline>
    <DeveloperReferenceMarkdown v-if="group.description" :html="group.description.html" />

    <Stack gap="none" class="divide-y divide-line">
      <NuxtLink
        v-for="entry in group.operations"
        :key="entry.id"
        :to="referencePath(version, entry.id)"
        class="hn-state-layer flex hn-interactive items-baseline gap-3 rounded-md px-2 py-2.5 hn-press-none"
      >
        <Text
          as="span"
          size="xs"
          weight="semibold"
          class="w-14 shrink-0 font-mono"
          :class="methodClass(entry.method)"
        >
          {{ entry.method }}
        </Text>
        <Text as="span" size="sm" weight="medium" class="shrink-0">{{ entry.summary }}</Text>
        <Code class="min-w-0 truncate text-xs text-muted">{{ entry.path }}</Code>
      </NuxtLink>
    </Stack>
  </Section>
</template>

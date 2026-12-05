<script setup lang="ts">
  import { Card, Heading, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { revisionTime } from '~/features/entry/time'
  import type { ChangePageData } from '~~/server/api/pages/create/wiki/changes/[id].get'

  defineOptions({ name: 'WikiChangesPart' })

  const props = defineProps<{
    part: ChangePageData['edit']['entries'][number]
    names: ChangePageData['names']
    several: boolean
  }>()

  const { t } = useLocaleText()
  const kind = computed(() => props.names[props.part.entry.type])
  const title = computed(() =>
    t('wiki.revision.eyebrow', {
      type: kind.value?.label ?? '',
      label: props.part.entry.label || t('common.untitled'),
    }),
  )
</script>

<template>
  <Stack gap="sm">
    <Inline gap="sm" align="baseline" justify="between">
      <Heading :level="2" size="xs" lang="ja">{{ title }}</Heading>
      <Inline gap="md">
        <Link
          v-if="part.revision"
          :as="NuxtLink"
          :to="`/entries/${part.entry.id}/history/${part.revision}`"
          class="text-sm"
        >
          {{ t('wiki.history.view') }}
        </Link>
        <Link :as="NuxtLink" :to="`/entries/${part.entry.id}/edit`" class="text-sm">
          {{ t('common.editEntry') }}
        </Link>
      </Inline>
    </Inline>
    <Text v-if="several && part.summary" size="sm" tone="muted">{{ part.summary }}</Text>
    <Text v-if="part.reverted_at" size="sm" tone="muted">
      {{ t('wiki.changes.partReverted', { time: revisionTime(part.reverted_at) }) }}
    </Text>
    <Card v-if="part.comparison" :padded="false" class="overflow-hidden">
      <WikiDiffTable
        :comparison="part.comparison"
        :type="part.entry.type"
        :names="kind?.properties ?? {}"
        :withdrawn="part.withdrawn"
      />
    </Card>
  </Stack>
</template>

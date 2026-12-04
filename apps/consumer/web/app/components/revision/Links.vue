<script setup lang="ts">
  import { Inline, Link, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import {
    getRevisionEditPath,
    getRevisionHistoryPath,
    type RevisionResourceSlug,
  } from '~/features/revision/resources'

  const props = defineProps<{
    resourceType: RevisionResourceSlug
    resourceId: number
  }>()

  const historyTo = computed(() => getRevisionHistoryPath(props.resourceType, props.resourceId))
  const editTo = computed(() => getRevisionEditPath(props.resourceType, props.resourceId))
  const { t } = useLocaleText()
</script>

<template>
  <Inline gap="none" align="center" class="gap-1 text-xs leading-none text-muted">
    <Link :as="NuxtLink" :to="historyTo" tone="neutral">{{ t('wiki.history.title') }}</Link>
    <Text as="span" size="xs" aria-hidden="true">/</Text>
    <Link :as="NuxtLink" :to="editTo" target="_blank" tone="neutral">
      {{ t('wiki.history.edit') }}
    </Link>
  </Inline>
</template>

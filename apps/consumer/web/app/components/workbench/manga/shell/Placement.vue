<script setup lang="ts">
  import { Alert, Stack, Text } from '@hina-ui/vue'
  import { placementHeading } from '~/features/workbench/manga/placement'
  import type { WorkbenchMangaProjectPageData } from '~~/server/api/pages/create/manga/[id].get'

  const props = defineProps<{ project: WorkbenchMangaProjectPageData['project'] }>()
  const { t } = useLocaleText()

  const reviewing = computed(() => !!props.project.viewer_role && props.project.status === 'REVIEW')
  const retrying = computed(
    () => props.project.mode === 'UPLOAD' && props.project.placement?.problem === 'failed',
  )
  const judging = computed(
    () =>
      reviewing.value &&
      !props.project.placement_complete &&
      (!props.project.placement || retrying.value),
  )
  const pending = computed(
    () => props.project.mode === 'TRANSLATION' && !props.project.placement?.applied,
  )
  const awaiting = computed(() => props.project.placement?.problem === 'awaiting')
</script>

<template>
  <Alert :open="judging" tone="info" :closable="false">
    {{ t('workbench.manga.placement.judging') }}
  </Alert>
  <Alert
    :open="reviewing && !!project.placement && !retrying"
    tone="info"
    :closable="false"
    :title="t('workbench.manga.info.place')"
  >
    <Stack v-if="project.placement" gap="xs">
      <Text size="sm">
        {{ placementHeading(project.placement)
        }}{{ pending ? t('workbench.manga.placement.pendingSuffix') : '' }}
      </Text>
      <Text v-if="awaiting" size="sm" tone="muted">
        {{ t('workbench.manga.placement.awaiting') }}
      </Text>
    </Stack>
  </Alert>
</template>

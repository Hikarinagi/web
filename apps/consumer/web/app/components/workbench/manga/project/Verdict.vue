<script setup lang="ts">
  import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@hina-ui/vue'
  import type { BackendMangaProject } from '~/features/workbench/manga/manga'
  import {
    placementBasis,
    placementHeading,
    placementMethod,
    placementOutcome,
  } from '~/features/workbench/manga/placement'

  defineProps<{
    project: Pick<BackendMangaProject, 'status' | 'hint' | 'placement' | 'placement_complete'>
  }>()
  const { t } = useLocaleText()
</script>

<template>
  <DescriptionList orientation="horizontal">
    <DescriptionTerm>{{ t('workbench.manga.verdict.suggested') }}</DescriptionTerm>
    <DescriptionDetails v-if="project.placement">
      {{
        t('workbench.manga.verdict.placement', {
          heading: placementHeading(project.placement),
          method: placementMethod(project.placement),
        })
      }}
    </DescriptionDetails>
    <DescriptionDetails v-else-if="project.status === 'REVIEW' && !project.placement_complete">
      {{ t('workbench.manga.verdict.pending') }}
    </DescriptionDetails>
    <DescriptionDetails v-else>{{ t('common.none') }}</DescriptionDetails>
    <template v-if="project.placement">
      <DescriptionTerm>{{ t('common.basis') }}</DescriptionTerm>
      <DescriptionDetails>
        {{ placementBasis(project.placement) || t('common.none') }}
      </DescriptionDetails>
      <DescriptionTerm>{{ t('common.result') }}</DescriptionTerm>
      <DescriptionDetails>{{ placementOutcome(project.placement) }}</DescriptionDetails>
    </template>
    <DescriptionTerm>{{ t('workbench.manga.verdict.hint') }}</DescriptionTerm>
    <DescriptionDetails>{{
      project.hint || t('workbench.manga.verdict.blank')
    }}</DescriptionDetails>
  </DescriptionList>
</template>

<script setup lang="ts">
  import {
    Button,
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Heading,
    Inline,
    Popover,
    Progress,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { TRANSLATION_QUALITY_LABEL } from '~/features/workbench/labels'

  const props = defineProps<{
    done: number
    total: number
    unit: string
    noun: string
    machine: number
    assisted: number
    threshold: number
    extra?: { label: string; value: string }[]
  }>()
  const { t } = useLocaleText()

  const label = computed(() => {
    if (!props.done) return null
    if (props.machine * 100 >= props.done * props.threshold)
      return TRANSLATION_QUALITY_LABEL.MACHINE
    return props.machine + props.assisted
      ? TRANSLATION_QUALITY_LABEL.MACHINE_EDITED
      : TRANSLATION_QUALITY_LABEL.HUMAN
  })
  const ratio = computed(() => (props.done ? Math.round((props.machine * 100) / props.done) : 0))
</script>

<template>
  <Popover align="end">
    <Button
      size="sm"
      variant="ghost"
      tone="neutral"
      :aria-label="t('workbench.editor.stats.progress')"
      class="shrink-0"
    >
      <Inline gap="sm" align="center" :wrap="false">
        <Progress :value="done" :max="Math.max(total, 1)" size="sm" class="w-20" />
        <Text as="span" size="xs" tone="muted" class="tabular-nums">
          {{ done }} / {{ total }} {{ unit }}
        </Text>
      </Inline>
    </Button>
    <template #content>
      <Stack gap="md" class="w-72">
        <Heading :level="4" size="sm">{{ t('workbench.editor.stats.progress') }}</Heading>
        <DescriptionList>
          <DescriptionTerm>{{ t('workbench.editor.stats.translated') }}</DescriptionTerm>
          <DescriptionDetails class="tabular-nums">{{ done }} {{ unit }}</DescriptionDetails>
          <DescriptionTerm>{{ t('workbench.editor.stats.untranslated') }}</DescriptionTerm>
          <DescriptionDetails class="tabular-nums"
            >{{ total - done }} {{ unit }}</DescriptionDetails
          >
          <template v-for="row in extra" :key="row.label">
            <DescriptionTerm>{{ row.label }}</DescriptionTerm>
            <DescriptionDetails class="tabular-nums">{{ row.value }}</DescriptionDetails>
          </template>
          <DescriptionTerm>{{ t('workbench.editor.stats.unedited') }}</DescriptionTerm>
          <DescriptionDetails class="tabular-nums">{{
            t('workbench.editor.stats.ratio', { noun, ratio })
          }}</DescriptionDetails>
          <DescriptionTerm>{{ t('workbench.editor.stats.label') }}</DescriptionTerm>
          <DescriptionDetails>{{ label ? t(label) : '—' }}</DescriptionDetails>
        </DescriptionList>
        <Text size="xs" tone="muted">
          {{
            t('workbench.editor.stats.note', {
              threshold,
              machine: t(TRANSLATION_QUALITY_LABEL.MACHINE!),
              edited: t(TRANSLATION_QUALITY_LABEL.MACHINE_EDITED!),
              human: t(TRANSLATION_QUALITY_LABEL.HUMAN!),
            })
          }}
        </Text>
      </Stack>
    </template>
  </Popover>
</template>

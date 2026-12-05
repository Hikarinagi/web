<script setup lang="ts">
  import { Indicator, Inline, Text } from '@hina-ui/vue'

  const props = defineProps<{
    check: { status: 'PENDING' | 'READY' | 'FAILED'; flagged: number | null } | null
  }>()

  const { t } = useLocaleText()

  const state = computed(() => {
    const check = props.check
    if (!check)
      return { tone: 'neutral' as const, label: t('workbench.manga.check.none'), pulse: false }
    if (check.status === 'PENDING')
      return { tone: 'neutral' as const, label: t('workbench.manga.check.pending'), pulse: true }
    if (check.status === 'FAILED')
      return { tone: 'danger' as const, label: t('workbench.manga.check.failed'), pulse: false }
    return check.flagged
      ? {
          tone: 'warning' as const,
          label: t('workbench.manga.check.flagged', { count: check.flagged }),
          pulse: false,
        }
      : { tone: 'success' as const, label: t('workbench.manga.check.clean'), pulse: false }
  })
</script>

<template>
  <Inline gap="sm" align="center" :wrap="false">
    <Indicator :tone="state.tone" :pulse="state.pulse" size="sm" />
    <Text size="sm" tone="muted" class="whitespace-nowrap">{{ state.label }}</Text>
  </Inline>
</template>

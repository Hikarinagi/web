<script setup lang="ts">
  import { readingTimeHours, type SpaceReadingStats } from '~/features/space/space'

  defineOptions({ name: 'SpaceTabsBookshelfStatsBar' })

  const props = defineProps<{ stats: SpaceReadingStats }>()

  const { t } = useLocaleText()

  const cells = computed(() => [
    {
      value: readingTimeHours(props.stats.total_read_time),
      unit: t('space.bookshelf.stats.hours'),
      label: t('space.bookshelf.stats.totalTime'),
    },
    {
      value: readingTimeHours(props.stats.week_read_time),
      unit: t('space.bookshelf.stats.hours'),
      label: t('space.bookshelf.stats.weekTime'),
    },
    {
      value: String(props.stats.streak_days),
      unit: t('space.bookshelf.stats.days'),
      label: t('space.bookshelf.stats.streak'),
    },
    {
      value: String(props.stats.reading_count),
      unit: '',
      label: t('space.bookshelf.stats.readingVolumes'),
    },
    {
      value: String(props.stats.finished_count),
      unit: '',
      label: t('space.bookshelf.stats.finishedVolumes'),
    },
  ])
</script>

<template>
  <SpaceTabsBookshelfStatsRow :cells="cells" />
</template>

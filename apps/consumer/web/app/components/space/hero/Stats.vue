<script setup lang="ts">
  import { Inline, Text } from '@hina-ui/vue'
  import type { SpacePageData } from '~~/server/api/pages/space/[id].get'

  defineOptions({ name: 'SpaceHeroStats' })

  const props = defineProps<{
    profile: SpacePageData['profile']
    statistics: SpacePageData['statistics']
  }>()

  const { t } = useLocaleText()

  const stats = computed(() => [
    { key: 'follows', value: props.profile.following_count, label: t('common.follow') },
    { key: 'followers', value: props.profile.follower_count, label: t('common.followers') },
    {
      key: 'played',
      value: props.statistics.played_galgame_count,
      label: t('space.hero.played'),
    },
    {
      key: 'read',
      value: props.statistics.read_light_novel_count,
      label: t('space.hero.read'),
    },
    {
      key: 'join',
      value: props.statistics.join_days,
      label: t('space.hero.days'),
      prefix: t('space.hero.joined'),
    },
  ])
</script>

<template>
  <Inline gap="md" class="gap-y-1 pt-0.5">
    <Inline v-for="stat in stats" :key="stat.key" as="span" gap="xs">
      <Text v-if="stat.prefix" as="span" size="sm" tone="muted">{{ stat.prefix }}</Text>
      <Text as="span" size="sm" weight="semibold">{{ stat.value }}</Text>
      <Text as="span" size="sm" tone="muted">{{ stat.label }}</Text>
    </Inline>
  </Inline>
</template>

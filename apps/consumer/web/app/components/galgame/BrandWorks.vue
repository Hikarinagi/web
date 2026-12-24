<script setup lang="ts">
  import { Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'
  import { nearbyBrandWorks } from '~/features/galgame/brand'
  import { topVotedMedia } from '~/utils/media/image'

  defineOptions({ name: 'GalgameBrandWorks' })
  const props = defineProps<{
    works: NonNullable<GalgamePageData['brand_works']>
    current: number
  }>()

  const { t } = useLocaleText()
  const nearby = computed(() =>
    nearbyBrandWorks(props.works, props.current).map(galgame => ({
      id: galgame.id,
      title: galgame.trans_title || galgame.origin_title,
      year: galgame.release_date?.slice(0, 4) ?? '',
      cover: topVotedMedia(galgame.covers),
    })),
  )
</script>

<template>
  <Stack v-if="nearby.length > 1" gap="sm">
    <Inline justify="between" align="center" :wrap="false">
      <Text size="sm" tone="muted">{{ t('galgame.brandWorks.title') }}</Text>
      <Inline gap="sm" align="center" :wrap="false">
        <Link :as="NuxtLink" :to="`/producers/${works.id}`" class="text-sm">
          {{ t('common.allCount', { count: works.list.meta.total_items }) }}
        </Link>
        <EntityFollowButton
          kind="producer"
          :entity-id="works.id"
          :name="works.name"
          :initial="works.following"
          quiet
        />
      </Inline>
    </Inline>
    <Stack gap="none">
      <Inline
        v-for="work in nearby"
        :key="work.id"
        gap="sm"
        align="center"
        :wrap="false"
        :class="
          cn(
            '-mx-2 rounded-md px-2 py-1.5 transition-colors duration-(--hn-duration-fast)',
            work.id === current ? 'bg-subtle' : 'hover:bg-subtle',
          )
        "
      >
        <HikariImage
          v-if="work.cover"
          :src="work.cover"
          alt=""
          :ratio="5 / 7"
          preset="thumbnail"
          class="w-7 shrink-0 rounded-sm"
        />
        <Link
          :as="NuxtLink"
          :to="`/galgames/${work.id}`"
          tone="neutral"
          :class="cn('min-w-0 flex-1 truncate text-sm', work.id === current && 'font-medium')"
        >
          {{ work.title }}
        </Link>
        <Text size="xs" tone="muted" class="tabular-nums">{{ work.year }}</Text>
      </Inline>
    </Stack>
  </Stack>
</template>

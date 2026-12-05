<script setup lang="ts">
  import { novelWork } from '~/features/landing/works'
  import { publicationStatusLabel } from '~/features/entry/status'
  import type { BackendNovelRankingItem } from '~/features/ranking/ranking'

  defineOptions({ name: 'LightNovelRankingRow' })
  const props = defineProps<{ item: BackendNovelRankingItem; eager?: boolean }>()

  const { t } = useLocaleText()
  const work = computed(() => novelWork(props.item))
  const note = computed(() =>
    props.item.publication_status && props.item.publication_status !== 'ONGOING'
      ? (publicationStatusLabel(props.item.publication_status) ?? '')
      : '',
  )
</script>

<template>
  <RankingRow
    :to="work.to"
    :rank="item.rank"
    :previous="item.previous"
    :title="work.title"
    :original="work.original"
    :author="work.sub"
    :cover="item.volume_cover ?? work.cover"
    :tags="item.tags"
    :score="item.rating.count >= 3 ? item.rating.average : null"
    :detail="item.volume_count ? t('common.browse.volumeCount', { count: item.volume_count }) : ''"
    :note="note"
    :eager="eager"
  />
</template>

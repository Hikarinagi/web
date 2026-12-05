<script setup lang="ts">
  import { Text } from '@hina-ui/vue'
  import type { MangaListItem } from '~/features/manga/explore'
  import { dateText } from '~/features/entry/date'
  import { publicationStatusLabel } from '~/features/entry/status'
  import { topVotedMedia } from '~/utils/media/image'

  defineOptions({ name: 'MangaBrowseRow' })
  const props = defineProps<{ item: MangaListItem }>()
  const { t } = useLocaleText()

  const latest = computed(() =>
    props.item.latest_volume_date
      ? dateText(String(props.item.latest_volume_date).slice(0, 10), 'DAY')
      : null,
  )
  const rated = computed(() => {
    const { average, count } = props.item.rating
    return count >= 3 && average !== null ? { average, count } : null
  })
  const status = computed(() => publicationStatusLabel(props.item.publication_status))
</script>

<template>
  <BrowseRow
    :to="`/mangas/${item.id}`"
    :title="item.name_cn || item.name"
    :original="item.name_cn ? item.name : undefined"
    :cover="topVotedMedia(item.covers)"
    ratio="2/3"
  >
    <template #meta>
      <Text v-if="item.author" size="xs" tone="muted" truncate lang="ja" class="min-w-0">
        {{ item.author.name }}
      </Text>
      <Text v-if="item.label" size="xs" tone="faint" truncate lang="ja" class="min-w-0">
        {{ item.label.name }}
      </Text>
    </template>
    <template v-if="rated || item.volume_count || latest || status" #extra>
      <LandingScore v-if="rated" :score="rated.average" :rated="rated.count" class="shrink-0" />
      <Text v-if="item.volume_count" size="xs" tone="muted" class="shrink-0 tabular-nums">
        {{ t('common.browse.volumeCount', { count: item.volume_count }) }}
      </Text>
      <Text v-if="latest" size="xs" tone="muted" class="shrink-0 tabular-nums">
        <Text as="span" size="xs" tone="muted" class="max-sm:hidden">{{
          t('common.browse.latestVolume')
        }}</Text
        >{{ latest }}
      </Text>
      <Text v-if="status" size="xs" tone="muted" truncate class="min-w-0">{{ status }}</Text>
    </template>
  </BrowseRow>
</template>

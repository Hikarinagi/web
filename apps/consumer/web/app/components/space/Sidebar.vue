<script setup lang="ts">
  import { DescriptionDetails, DescriptionList, DescriptionTerm, Panel, Stack } from '@hina-ui/vue'
  import type { SpacePageData } from '~~/server/api/pages/space/[id].get'

  defineOptions({ name: 'SpaceSidebar' })

  const props = defineProps<{
    statistics: SpacePageData['statistics']
    going: SpacePageData['going']
    status: SpacePageData['status']
    isSelf: boolean
  }>()

  const favoriteTotal = computed(
    () =>
      props.statistics.favorite_galgame_count +
      props.statistics.favorite_light_novel_count +
      props.statistics.favorite_article_count +
      props.statistics.favorite_post_count,
  )

  const editedTotal = computed(
    () =>
      props.statistics.edited_galgame_count +
      props.statistics.edited_light_novel_count +
      props.statistics.edited_light_novel_volume_count +
      props.statistics.edited_person_count +
      props.statistics.edited_character_count +
      props.statistics.edited_producer_count,
  )

  const { t } = useLocaleText()

  const infoRows = computed(() => [
    { label: t('space.sidebar.joinDays'), value: props.statistics.join_days },
    { label: t('space.sidebar.articles'), value: props.statistics.created_article_count },
    { label: t('space.sidebar.posts'), value: props.statistics.created_post_count },
    { label: t('space.sidebar.played'), value: props.statistics.played_galgame_count },
    { label: t('space.sidebar.read'), value: props.statistics.read_light_novel_count },
    { label: t('space.sidebar.favorites'), value: favoriteTotal.value },
    { label: t('space.sidebar.wikiEdits'), value: editedTotal.value },
  ])
</script>

<template>
  <Stack gap="lg">
    <SpaceSidebarCheckIn v-if="isSelf && status" :status="status" />

    <Panel :title="t('space.sidebar.info')" :padded="false">
      <DescriptionList
        class="grid grid-cols-2 gap-y-3 px-(--hn-panel-p) pb-(--hn-panel-p) text-sm [&>dd]:m-0! [&>dt]:m-0!"
      >
        <template v-for="row in infoRows" :key="row.label">
          <DescriptionTerm class="font-normal text-muted">{{ row.label }}</DescriptionTerm>
          <DescriptionDetails class="text-end font-semibold text-fg">
            {{ row.value }}
          </DescriptionDetails>
        </template>
      </DescriptionList>
    </Panel>

    <Panel
      v-if="going.items.length"
      :title="t('common.playingReading')"
      :count="going.meta.total_items"
      :padded="false"
    >
      <FeedSidebarStatusBoard :items="going.items" />
    </Panel>
  </Stack>
</template>

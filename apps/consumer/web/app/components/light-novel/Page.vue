<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { EntryReview } from '~/components/entry/Reviews.vue'
  import { entryRating } from '~/features/entry/rating'
  import { usePageTone } from '~/features/entry/usePageTone'
  import { tagRoute } from '~/features/light-novel/explore'
  import { shelfGroups } from '~/features/light-novel/sets'
  import { useLightNovelRate } from '~/features/light-novel/useLightNovelRate'
  import { topVotedMedia } from '~/utils/media/image'
  import { getLightNovelCover, getLightNovelTitle } from '~/utils/media/light-novel'
  import type { LightNovelPageData } from '~~/server/api/pages/light-novels/[id].get'

  defineOptions({ name: 'LightNovelPage' })
  const props = defineProps<{ data: LightNovelPageData; lightNovelId: number }>()

  const title = computed(() => getLightNovelTitle(props.data.light_novel))
  const shelf = computed(() => shelfGroups(props.data))
  const hash = computed(() => {
    const cover =
      shelf.value[0]!.items.at(-1)?.display_cover ?? getLightNovelCover(props.data.light_novel)
    return cover?.thumb_hash ?? null
  })
  usePageTone(hash, { paper: true })

  const { t } = useLocaleText()
  const rating = computed(() =>
    entryRating(props.data.rate_stats, [
      t('lightNovel.rating.plan'),
      t('lightNovel.rating.going'),
      t('lightNovel.rating.completed'),
    ]),
  )
  const reviews = computed<EntryReview[]>(() =>
    props.data.top_rates.items.map(item => ({
      id: item.id,
      score: item.rate,
      text: item.rate_content,
      spoiler: item.is_spoiler,
      rater: item.rater,
      status: codeText('lightNovelRateStatus', item.status) ?? undefined,
      likes: item.like_count,
      liked: item.my_value === 1,
      date: item.created_at.slice(0, 10),
    })),
  )
  const characters = computed(() =>
    props.data.characters.map(item => ({
      id: item.character.id,
      name: item.character.trans_name || item.character.name,
      image: item.character.image,
    })),
  )
  const works = (list: LightNovelPageData['author_works']) =>
    (list?.items ?? [])
      .filter(item => item.light_novel.id !== props.lightNovelId)
      .slice(0, 5)
      .map(({ light_novel: work }) => ({
        id: work.id,
        title: work.name_cn || work.name,
        to: `/light-novels/${work.id}`,
        cover: topVotedMedia(work.covers),
        year: work.publication_date?.slice(0, 4),
      }))
  const shownWorks = computed(() => [
    ...props.data.relations.map(item => item.target_light_novel.id),
    ...works(props.data.author_works).map(work => work.id),
    ...works(props.data.illustrator_works).map(work => work.id),
  ])
  const external = computed(() =>
    props.data.light_novel.bangumi_book_id
      ? [
          {
            label: 'Bangumi',
            href: `https://bgm.tv/subject/${props.data.light_novel.bangumi_book_id}`,
          },
        ]
      : [],
  )

  const rateCtl = useLightNovelRate(props.lightNovelId, props.data.my_rate)
  const rateOpen = ref(false)
</script>

<template>
  <Stack gap="none" class="relative isolate min-h-screen bg-canvas">
    <LightNovelHero
      :light-novel="data.light_novel"
      :volumes="data.volumes"
      :sets="data.sets"
      :people="data.people"
      :producers="data.producers"
      :my-rate="data.my_rate"
      :favorited="data.favorite?.favorited ?? false"
      :progress="data.progress"
      :rating="rating"
    />

    <Stack
      gap="xl"
      class="mx-auto w-full max-w-(--entry-container) px-4 pb-16 lg:grid lg:grid-cols-[minmax(0,1fr)_var(--rail-right)] lg:items-start lg:gap-10 lg:px-6"
    >
      <Stack gap="none" class="min-w-0 gap-12">
        <Stack v-if="shelf.some(group => group.items.length)" gap="md">
          <LightNovelShelf :groups="shelf" :progress="data.progress" />
        </Stack>
        <Stack v-if="data.outline.length" gap="md">
          <LightNovelOutlineSection
            :outline="data.outline"
            :volumes="data.volumes"
            :progress="data.progress"
          />
        </Stack>
        <Stack v-if="characters.length" gap="md"
          ><EntryCharacters
            :characters="characters"
            :work="{ kind: 'light-novel', id: lightNovelId }"
        /></Stack>
        <Stack gap="md"><LightNovelRelations :relations="data.relations" /></Stack>
        <Stack gap="md">
          <EntryReviews
            :reviews="reviews"
            :count="data.rate_stats.content_count"
            :to="`/light-novels/${lightNovelId}/rates`"
            like-kind="light_novel_rate"
            :work-id="lightNovelId"
            @write="rateOpen = true"
          />
        </Stack>
        <WorkLongReviews :articles="data.articles" />
        <EntryCollectors
          resource="light-novels"
          :work-id="lightNovelId"
          :initial="data.collectors"
        />
      </Stack>
      <Stack as="aside" gap="xl" class="lg:sticky lg:top-[calc(var(--app-header-height)+1.5rem)]">
        <LightNovelFacts
          :light-novel="data.light_novel"
          :volumes="data.volumes"
          :sets="data.sets"
          :people="data.people"
          :producers="data.producers"
        />
        <EntryTags
          resource="light-novels"
          :work-id="lightNovelId"
          :tags="data.tags"
          :tag-route="tagRoute"
          cast-section="characters"
        />
        <EntryRailWorks
          :title="t('lightNovel.page.authorWorks')"
          :works="works(data.author_works)"
        />
        <EntryRailWorks
          :title="t('lightNovel.page.illustratorWorks')"
          :works="works(data.illustrator_works)"
        />
        <EntryMeta
          :contributors="data.contributors"
          resource-type="light-novel"
          :resource-id="lightNovelId"
          :external="external"
          :views="data.light_novel.views"
        />
      </Stack>
    </Stack>

    <LightNovelRecommend :work-id="lightNovelId" :exclude="shownWorks" />

    <LightNovelRateDialog
      v-model:visible="rateOpen"
      :light-novel-id="lightNovelId"
      :rate="rateCtl.rate.value"
      :work-title="title"
      :upsert="rateCtl.upsert"
      :remove="rateCtl.remove"
    />
  </Stack>
</template>

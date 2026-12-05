<script setup lang="ts">
  import { DescriptionDetails, DescriptionList, DescriptionTerm, Link, Stack } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { LightNovelVolumePageData } from '~~/server/api/pages/light-novel-volumes/[id].get'
  import { dateText } from '~/features/entry/date'
  import { roleLabel } from '~/features/entry/role'
  import { volumePrice } from '~/features/light-novel-volume/price'
  import { getLightNovelTitle, getLightNovelVolumeLabel } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelVolumeFacts' })
  const props = defineProps<{
    volume: LightNovelVolumePageData['volume']
    lightNovel: LightNovelVolumePageData['light_novel']
    people: LightNovelVolumePageData['people']
  }>()

  const { t } = useLocaleText()
  const label = computed(() => getLightNovelVolumeLabel(props.volume))
  const price = computed(() => volumePrice(props.volume))
  const groups = computed(() => {
    const map = new Map<string, { id: number; name: string }[]>()
    for (const item of props.people) {
      const key = roleLabel(item.code, 'SERIES')
      map.set(key, [...(map.get(key) ?? []), item.person])
    }
    return [...map].map(([key, people]) => ({ key, people }))
  })
  const organizations = computed(() =>
    [
      {
        key: t('common.facts.label'),
        items: props.volume.labels.map(item => ({
          ...item,
          to: `/light-novels/bunko/${item.id}`,
        })),
      },
      {
        key: t('common.facts.publisher'),
        items: props.volume.publishers.map(item => ({ ...item, to: `/producers/${item.id}` })),
      },
    ].filter(group => group.items.length),
  )
</script>

<template>
  <DescriptionList
    orientation="horizontal"
    class="gap-x-4 gap-y-2 text-sm [&_dd]:text-fg [&_dt]:text-muted"
  >
    <DescriptionTerm>{{ t('common.facts.series') }}</DescriptionTerm>
    <DescriptionDetails>
      <Link :as="NuxtLink" :to="`/light-novels/${lightNovel.id}`" tone="neutral">
        {{ getLightNovelTitle(lightNovel) }}
      </Link>
    </DescriptionDetails>
    <template v-if="label">
      <DescriptionTerm>{{ t('common.facts.volumeNumber') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">{{ label }}</DescriptionDetails>
    </template>
    <template v-if="volume.publication_date">
      <DescriptionTerm>{{ t('common.facts.releaseDate') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">
        {{ dateText(volume.publication_date, volume.publication_date_precision) }}
      </DescriptionDetails>
    </template>
    <template v-if="volume.pages">
      <DescriptionTerm>{{ t('common.facts.pages') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">
        {{ t('common.facts.pageCount', { count: volume.pages }) }}
      </DescriptionDetails>
    </template>
    <template v-if="price">
      <DescriptionTerm>{{ t('common.facts.price') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">{{ price }}</DescriptionDetails>
    </template>
    <template v-if="volume.isbn">
      <DescriptionTerm>ISBN</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">{{ volume.isbn }}</DescriptionDetails>
    </template>
    <template v-for="group in organizations" :key="group.key">
      <DescriptionTerm>{{ group.key }}</DescriptionTerm>
      <DescriptionDetails>
        <Stack gap="none">
          <Link
            v-for="item in group.items"
            :key="item.id"
            :as="NuxtLink"
            :to="item.to"
            tone="neutral"
            class="self-start"
            lang="ja"
          >
            {{ item.name }}
          </Link>
        </Stack>
      </DescriptionDetails>
    </template>
    <template v-for="group in groups" :key="group.key">
      <DescriptionTerm>{{ group.key }}</DescriptionTerm>
      <DescriptionDetails>
        <Stack gap="none">
          <Link
            v-for="person in group.people"
            :key="person.id"
            :as="NuxtLink"
            :to="`/people/${person.id}`"
            tone="neutral"
            class="self-start"
            lang="ja"
          >
            {{ person.name }}
          </Link>
        </Stack>
      </DescriptionDetails>
    </template>
    <template v-if="volume.read_times">
      <DescriptionTerm>{{ t('common.read') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">
        {{ t('common.facts.readCount', { count: volume.read_times }) }}
      </DescriptionDetails>
    </template>
  </DescriptionList>
</template>

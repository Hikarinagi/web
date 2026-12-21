<script setup lang="ts">
  import {
    Button as HnButton,
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Link,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { LightNovelPageData } from '~~/server/api/pages/light-novels/[id].get'
  import { dateText } from '~/features/entry/date'
  import { roleLabel } from '~/features/entry/role'
  import { publicationStatusLabel } from '~/features/entry/status'

  defineOptions({ name: 'LightNovelFacts' })
  const props = defineProps<{
    lightNovel: LightNovelPageData['light_novel']
    volumes: LightNovelPageData['volumes']
    sets: LightNovelPageData['sets']
    people: LightNovelPageData['people']
    producers: LightNovelPageData['producers']
  }>()

  const { t } = useLocaleText()
  const ORGANIZATION_ROLES = ['PUBLISHER', 'CHINESE_PUBLISHER', 'LABEL', 'MAGAZINE']
  const COLLAPSED = 2
  const allAliases = ref(false)
  const groups = computed(() => {
    const map = new Map<string, { id: number | null; name: string }[]>()
    for (const item of props.people) {
      const label = roleLabel(item.code, 'SERIES')
      map.set(label, [...(map.get(label) ?? []), item.person])
    }
    for (const item of props.lightNovel.credit_names) {
      if (ORGANIZATION_ROLES.includes(item.code)) continue
      const label = roleLabel(item.code, 'SERIES')
      map.set(label, [...(map.get(label) ?? []), { id: null, name: item.name }])
    }
    return [...map].map(([label, people]) => ({ label, people }))
  })
  const organizations = computed(() => {
    const map = new Map<string, { id: number | null; name: string; to: string | null }[]>()
    for (const item of props.producers) {
      const label = roleLabel(item.code, 'SERIES')
      const to =
        item.code === 'LABEL'
          ? `/light-novels/bunko/${item.producer.id}`
          : `/producers/${item.producer.id}`
      map.set(label, [...(map.get(label) ?? []), { ...item.producer, to }])
    }
    for (const item of props.lightNovel.credit_names) {
      if (!ORGANIZATION_ROLES.includes(item.code)) continue
      const label = roleLabel(item.code, 'SERIES')
      map.set(label, [...(map.get(label) ?? []), { id: null, name: item.name, to: null }])
    }
    return [...map].map(([label, items]) => ({ label, items }))
  })
  const several = computed(() => props.sets.length > 1)
  const last = computed(() =>
    several.value ? undefined : props.volumes.findLast(volume => volume.publication_date),
  )
  const status = computed(() =>
    [
      publicationStatusLabel(props.lightNovel.publication_status),
      props.volumes.length && !several.value
        ? t('common.volume.total', { count: props.volumes.length })
        : '',
    ]
      .filter(Boolean)
      .join(t('common.commaSeparator')),
  )
</script>

<template>
  <DescriptionList
    orientation="horizontal"
    class="gap-x-4 gap-y-2 text-sm [&_dd]:text-fg [&_dt]:text-muted"
  >
    <template v-for="group in groups" :key="group.label">
      <DescriptionTerm>{{ group.label }}</DescriptionTerm>
      <DescriptionDetails>
        <Stack gap="none">
          <template v-for="person in group.people" :key="person.id ?? person.name">
            <Link
              v-if="person.id !== null"
              :as="NuxtLink"
              :to="`/people/${person.id}`"
              tone="neutral"
              class="self-start"
              lang="ja"
            >
              {{ person.name }}
            </Link>
            <Text v-else as="span" size="sm" lang="ja">{{ person.name }}</Text>
          </template>
        </Stack>
      </DescriptionDetails>
    </template>
    <template v-for="group in organizations" :key="group.label">
      <DescriptionTerm>{{ group.label }}</DescriptionTerm>
      <DescriptionDetails>
        <Stack gap="none">
          <template v-for="item in group.items" :key="item.id ?? item.name">
            <Link
              v-if="item.to"
              :as="NuxtLink"
              :to="item.to"
              tone="neutral"
              class="self-start"
              lang="ja"
            >
              {{ item.name }}
            </Link>
            <Text v-else as="span" size="sm" lang="ja">{{ item.name }}</Text>
          </template>
        </Stack>
      </DescriptionDetails>
    </template>
    <template v-if="status">
      <DescriptionTerm>{{ t('common.status') }}</DescriptionTerm>
      <DescriptionDetails>{{ status }}</DescriptionDetails>
    </template>
    <template v-if="several">
      <DescriptionTerm>{{ t('common.facts.volumes') }}</DescriptionTerm>
      <DescriptionDetails>
        <LightNovelFactsVolumes :sets="sets" />
      </DescriptionDetails>
    </template>
    <template v-if="!several && lightNovel.publication_date">
      <DescriptionTerm>{{ t('lightNovel.facts.firstVolume') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">
        {{ dateText(lightNovel.publication_date, lightNovel.publication_date_precision) }}
      </DescriptionDetails>
    </template>
    <template v-if="last">
      <DescriptionTerm>{{ t('lightNovel.facts.latestVolume') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">
        {{ dateText(last.publication_date, last.publication_date_precision) }}
      </DescriptionDetails>
    </template>
    <template v-if="lightNovel.read_times">
      <DescriptionTerm>{{ t('common.read') }}</DescriptionTerm>
      <DescriptionDetails class="tabular-nums">
        {{ t('common.facts.readCount', { count: lightNovel.read_times }) }}
      </DescriptionDetails>
    </template>
    <template v-if="lightNovel.other_names.length">
      <DescriptionTerm>{{ t('common.facts.aliases') }}</DescriptionTerm>
      <DescriptionDetails class="wrap-anywhere">
        <Stack gap="none">
          <Text
            v-for="(alias, index) in lightNovel.other_names"
            v-show="index < COLLAPSED || allAliases"
            :key="alias"
            as="span"
            size="sm"
          >
            {{ alias }}
          </Text>
          <HnButton
            v-if="lightNovel.other_names.length > COLLAPSED"
            variant="link"
            size="sm"
            class="self-start"
            @click="allAliases = !allAliases"
          >
            {{
              allAliases
                ? t('common.collapse')
                : t('common.facts.moreAliases', {
                    count: lightNovel.other_names.length - COLLAPSED,
                  })
            }}
          </HnButton>
        </Stack>
      </DescriptionDetails>
    </template>
  </DescriptionList>
</template>

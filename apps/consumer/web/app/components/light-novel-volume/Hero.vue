<script setup lang="ts">
  import { IconButton, Inline, Link, Section, Stack, Text } from '@hina-ui/vue'
  import { ChevronLeft, ChevronRight } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { LightNovelVolumePageData } from '~~/server/api/pages/light-novel-volumes/[id].get'
  import { dateText } from '~/features/entry/date'
  import {
    getLightNovelTitle,
    getLightNovelVolumeLabel,
    getLightNovelVolumeTitle,
  } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelVolumeHero' })
  const props = defineProps<{
    volume: LightNovelVolumePageData['volume']
    lightNovel: LightNovelVolumePageData['light_novel']
    people: LightNovelVolumePageData['people']
    progress: LightNovelVolumePageData['progress']
    myRate: LightNovelVolumePageData['my_rate']
    index: number
    total: number
    previous?: LightNovelVolumePageData['volumes'][number]
    next?: LightNovelVolumePageData['volumes'][number]
  }>()
  const emit = defineEmits<{
    progressChange: [NonNullable<LightNovelVolumePageData['progresses']>]
  }>()

  const { t } = useLocaleText()
  const title = computed(() => getLightNovelVolumeTitle(props.volume))
  const heading = computed(
    () =>
      props.volume.name_cn ||
      getLightNovelVolumeLabel(props.volume) ||
      getLightNovelVolumeTitle(props.volume),
  )
  const original = computed(() =>
    props.volume.name && props.volume.name !== heading.value ? props.volume.name : null,
  )
  const seriesTitle = computed(() => getLightNovelTitle(props.lightNovel))
  const cover = computed(() => props.volume.display_cover)
  const groups = computed(() =>
    ['author', 'illustrator'].flatMap(relation => {
      const people = props.people.filter(item => item.relation === relation)
      return people.length
        ? [
            {
              label: getLightNovelPersonRelationLabel(relation),
              people: people.map(item => item.person),
            },
          ]
        : []
    }),
  )
</script>

<template>
  <Section class="bg-(--tone-soft) transition-colors duration-500 dark:bg-(--tone-deep-2)">
    <Stack
      gap="xl"
      class="mx-auto w-full max-w-(--entry-container) px-4 pt-[calc(var(--app-header-height)+1.5rem)] pb-10 lg:flex-row lg:items-center lg:gap-14 lg:px-6 lg:pt-[calc(var(--app-header-height)+3rem)] lg:pb-14"
    >
      <Stack gap="md" align="center" class="lg:items-start">
        <Transition
          appear
          enter-active-class="transition-opacity duration-(--hn-duration-base) ease-(--hn-ease-enter)"
          enter-from-class="opacity-0"
        >
          <EntryBookCover
            :media="cover"
            :alt="t('common.coverAlt', { title })"
            preload
            :width="480"
            class="w-(--volume-cover-sm) shrink-0 shadow-2xl lg:w-(--volume-cover)"
          >
            <NsfwControl :images="[cover]" class="absolute bottom-2 left-3" />
          </EntryBookCover>
        </Transition>
        <Inline gap="xs" align="center" justify="center" :wrap="false" class="w-full">
          <IconButton
            :as="previous ? NuxtLink : undefined"
            :to="previous ? `/light-novel-volumes/${previous.id}` : undefined"
            :label="t('common.volume.previous')"
            size="sm"
            variant="ghost"
            tone="neutral"
            :disabled="!previous"
          >
            <ChevronLeft />
          </IconButton>
          <Text size="sm" tone="muted" class="w-20 text-center tabular-nums">
            {{ index + 1 }} / {{ total }}
          </Text>
          <IconButton
            :as="next ? NuxtLink : undefined"
            :to="next ? `/light-novel-volumes/${next.id}` : undefined"
            :label="t('common.volume.next')"
            size="sm"
            variant="ghost"
            tone="neutral"
            :disabled="!next"
          >
            <ChevronRight />
          </IconButton>
        </Inline>
      </Stack>

      <Stack gap="lg" class="min-w-0 flex-1 lg:max-w-2xl">
        <Stack as="h1" gap="sm">
          <Link
            :as="NuxtLink"
            :to="`/light-novels/${lightNovel.id}`"
            tone="neutral"
            class="self-start text-sm font-medium text-muted"
          >
            {{ seriesTitle }}
          </Link>
          <Text
            as="span"
            class="text-2xl leading-snug font-semibold tracking-tight text-balance [word-break:auto-phrase] lg:text-3xl"
          >
            {{ heading }}
          </Text>
        </Stack>
        <Text v-if="original" lang="ja" size="sm" tone="muted">{{ original }}</Text>

        <Stack gap="xs">
          <Inline gap="none" class="gap-x-4 gap-y-1">
            <Inline
              v-for="group in groups"
              :key="group.label"
              gap="xs"
              align="baseline"
              :wrap="false"
            >
              <Inline gap="none" align="baseline" :wrap="false">
                <template v-for="(person, i) in group.people" :key="person.id">
                  <Text v-if="i" as="span" size="sm" tone="muted">
                    {{ t('common.listSeparator') }}
                  </Text>
                  <Link
                    :as="NuxtLink"
                    :to="`/people/${person.id}`"
                    tone="neutral"
                    class="text-sm font-medium"
                    lang="ja"
                  >
                    {{ person.name }}
                  </Link>
                </template>
              </Inline>
              <Text as="span" size="sm" tone="muted">{{ group.label }}</Text>
            </Inline>
          </Inline>
          <Text v-if="volume.publication_date" size="sm" tone="muted" class="tabular-nums">
            {{
              t('common.released', {
                date: dateText(volume.publication_date, volume.publication_date_precision),
              })
            }}
          </Text>
        </Stack>

        <LightNovelVolumeHeroProgress
          :volume-id="volume.id"
          :progress="progress"
          :preceding-count="index + 1"
          @change="emit('progressChange', $event)"
        />
        <LightNovelVolumeHeroCta :volume="volume" :progress="progress" :my-rate="myRate" />
        <LightNovelVolumeHeroClaim :volume-id="volume.id" :provider="volume.epub_provider" />
      </Stack>
    </Stack>
  </Section>
</template>

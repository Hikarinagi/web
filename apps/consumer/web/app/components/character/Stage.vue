<script setup lang="ts">
  import { Heading, Inline, LineClamp, Link, Section, Select, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { CharacterPageData } from '~~/server/api/pages/characters/[id].get'
  import {
    voiceSummary,
    yearOf,
    type Appearance,
    type CastMember,
  } from '~/features/character/appearances'

  defineOptions({ name: 'CharacterStage' })
  const props = defineProps<{
    character: CharacterPageData['character']
    contributors: CharacterPageData['contributors']
    appearances: Appearance[]
    work: Appearance | null
    cast: CastMember[]
    external: { label: string; href: string }[]
  }>()
  const selected = defineModel<string>({ required: true })

  const view = computed(() => props.work ?? props.character)
  const voices = computed(() => voiceSummary(props.appearances))
  const single = computed(() => props.appearances.length === 1)
  const { t } = useLocaleText()
  const year = (date: string | null) => yearOf(date) ?? t('common.yearUnknown')
  const options = computed(() =>
    [...props.appearances].reverse().map(item => ({
      value: item.key,
      label: t('character.stage.option', { title: item.title, year: year(item.date) }),
    })),
  )
</script>

<template>
  <Section>
    <Stack
      gap="lg"
      class="mx-auto w-full max-w-(--entry-container) px-4 pt-[calc(var(--app-header-height)+1.5rem)] lg:px-6 lg:pt-[calc(var(--app-header-height)+2rem)]"
    >
      <Stack gap="lg" class="lg:flex-row lg:items-end lg:gap-10">
        <CharacterPortrait
          v-if="view.image"
          :image="view.image"
          :alt="character.name"
          class="mx-auto w-60 shrink-0 lg:mx-0 lg:w-(--char-image)"
        >
          <NsfwControl :images="[view.image, work?.cover]" class="absolute bottom-2 left-2" />
        </CharacterPortrait>
        <Stack gap="md" class="min-w-0 flex-1 self-start">
          <Inline v-if="work" gap="sm" align="center" :wrap="false" class="min-w-0">
            <NuxtLink
              :to="work.path"
              class="block w-8 shrink-0 hn-interactive rounded-sm"
              :aria-label="work.title"
            >
              <HikariImage
                :src="work.cover"
                :alt="work.title"
                :ratio="7 / 10"
                preset="thumbnail"
                image-class="object-cover"
                class="w-full overflow-hidden rounded-sm bg-subtle ring-1 ring-black/5"
              />
            </NuxtLink>
            <Select
              v-if="!single"
              v-model="selected"
              :options="options"
              size="sm"
              :aria-label="t('character.stage.pick')"
              class="max-w-80 min-w-0"
            />
            <Inline v-else gap="sm" align="baseline" :wrap="false" class="min-w-0">
              <Link
                :as="NuxtLink"
                :to="work.path"
                tone="neutral"
                class="truncate text-sm"
                lang="ja"
              >
                {{ work.title }}
              </Link>
              <Text as="span" size="sm" tone="muted" class="shrink-0 tabular-nums">
                {{ year(work.date) }}
              </Text>
            </Inline>
          </Inline>

          <Stack gap="xs">
            <Text v-if="character.reading" size="sm" tone="muted" lang="ja" class="tracking-wider">
              {{ character.reading }}
            </Text>
            <Heading :level="1" lang="ja" class="text-4xl leading-tight font-semibold lg:text-5xl">
              {{ character.name }}
            </Heading>
            <Text v-if="character.aliases.length" size="sm" tone="muted" lang="ja">
              {{ formatList(character.aliases) }}
            </Text>
          </Stack>

          <Inline v-if="voices.length" gap="none" class="gap-x-4 gap-y-1" align="baseline">
            <Text as="span" size="sm" tone="muted">CV</Text>
            <Inline
              v-for="voice in voices"
              :key="voice.text"
              gap="xs"
              align="baseline"
              :wrap="false"
            >
              <Link
                v-if="voice.person"
                :as="NuxtLink"
                :to="`/people/${voice.person}`"
                tone="neutral"
                class="font-medium"
                lang="ja"
              >
                {{ voice.text }}
              </Link>
              <Text v-else as="span" weight="medium" lang="ja">{{ voice.text }}</Text>
              <Text v-if="!single" as="span" size="xs" tone="muted" class="tabular-nums">
                {{ t('common.workCount', { count: voice.count }) }}
              </Text>
            </Inline>
          </Inline>

          <CharacterProfile :profile="view.profile" :character-id="character.id" />

          <Stack v-if="view.shown_intro" gap="xs">
            <Text v-if="work?.intro_from" size="xs" tone="muted">
              {{ t('character.stage.introFrom', { title: work.intro_from }) }}
            </Text>
            <LineClamp
              :key="view.shown_intro.text"
              :lines="6"
              :expand-label="t('common.expand')"
              :collapse-label="t('common.collapse')"
            >
              <Text
                class="leading-relaxed whitespace-pre-line"
                :lang="view.shown_intro.language ?? 'ja'"
              >
                {{ view.shown_intro.text }}
              </Text>
            </LineClamp>
          </Stack>
        </Stack>
        <Stack
          justify="between"
          gap="lg"
          class="hidden w-(--rail-right) shrink-0 self-stretch lg:flex"
        >
          <Inline justify="end">
            <ShareButton
              :to="`/characters/${character.id}`"
              :tooltip="t('common.share')"
              size="sm"
            />
          </Inline>
          <EntryMeta
            plain
            :contributors="contributors"
            resource-type="character"
            :resource-id="character.id"
            :external="external"
          />
        </Stack>
      </Stack>
      <CharacterCast :cast="cast" :character-id="character.id" :work="work" />
    </Stack>
  </Section>
</template>

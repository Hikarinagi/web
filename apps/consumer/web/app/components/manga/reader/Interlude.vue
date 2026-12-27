<script setup lang="ts">
  import { Button, Center, Heading, Inline, Stack, Text } from '@hina-ui/vue'
  import type { MangaReadingUnit } from '@hikarinagi/shared'
  import type { ShelfJoin } from '~/features/shelf/useJoin'
  import type { useShelf } from '~/features/shelf/useShelf'

  defineOptions({ name: 'MangaReaderInterlude' })

  const props = defineProps<{
    mangaId: number
    mangaTitle: string
    unit: MangaReadingUnit
    noun: string
    label: string
    nextLabel: string | null
    nextLocked: boolean
    hasPrevious: boolean
    serializing: boolean
    continueChapters: boolean
    shelf: ReturnType<typeof useShelf>
    join: ShelfJoin
    hidden: boolean
    saving: boolean
  }>()

  const emit = defineEmits<{
    next: []
    previous: []
    continueChapters: []
    hide: [value: boolean]
  }>()

  const { t } = useLocaleText()
  const { offer } = props.join
  const lastText = computed(() => {
    if (props.unit === 'volume') return t('manga.reader.interlude.lastVolume')
    if (props.unit === 'extra') return t('manga.reader.interlude.lastExtra')
    return props.serializing
      ? t('manga.reader.interlude.latestChapter')
      : t('manga.reader.interlude.lastChapter')
  })
</script>

<template>
  <Center class="h-full w-full px-6">
    <Stack align="center" gap="lg" class="w-full max-w-90 text-center">
      <Stack gap="xs">
        <Text size="sm" tone="muted">{{ t('manga.reader.interlude.end', { noun }) }}</Text>
        <Heading :level="2" size="2xl">{{ label }}</Heading>
      </Stack>

      <Stack v-if="nextLabel && !nextLocked" gap="sm" class="w-full">
        <Button size="lg" block @click="emit('next')">{{
          t('manga.reader.interlude.next', { noun, label: nextLabel })
        }}</Button>
        <Text size="sm" tone="muted">{{ t('manga.reader.interlude.turn') }}</Text>
      </Stack>
      <Stack v-else-if="nextLabel" gap="sm" class="w-full">
        <Button login-required size="lg" block>{{
          t('manga.reader.interlude.loginNext', { noun })
        }}</Button>
        <Text size="sm" tone="muted">{{ nextLabel }}</Text>
      </Stack>
      <Stack v-else gap="sm" class="w-full">
        <Text weight="medium">{{ lastText }}</Text>
        <Button v-if="continueChapters" size="lg" block @click="emit('continueChapters')">
          {{ t('manga.reader.interlude.continueChapters') }}
        </Button>
      </Stack>

      <Button v-if="hasPrevious" variant="soft" tone="neutral" size="lg" @click="emit('previous')">
        {{ t('manga.reader.previous', { noun }) }}
      </Button>

      <ShelfJoinCard
        v-if="offer"
        kind="manga"
        :shelf="shelf"
        :join="join"
        :hidden="hidden"
        :saving="saving"
        :ongoing="serializing"
        @hide="value => emit('hide', value)"
      />
      <Inline justify="center" :wrap="false">
        <FavoriteToggle
          :id="mangaId"
          type="manga"
          variant="bar"
          pill
          :picker-title="t('common.favoritePicker', { title: mangaTitle })"
        />
        <ShelfToggle v-if="!offer" :shelf="shelf" />
        <ShareButton :to="`/mangas/${mangaId}`" :tooltip="t('common.share')" pill />
      </Inline>
    </Stack>
  </Center>
</template>

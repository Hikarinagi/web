<script setup lang="ts">
  import { AspectRatio, Inline, Stack, Text } from '@hina-ui/vue'
  import type { RouteLocationRaw } from 'vue-router'
  import { dateText } from '~/features/entry/date'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import { codeLabel } from '~/features/wiki/values'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiGameReleaseRow' })

  const props = defineProps<{
    release: number
    game: number
    to: RouteLocationRaw
    active: boolean
    state: 'created' | 'changed' | 'deleted' | null
    deletable: boolean
  }>()
  const emit = defineEmits<{ erase: [on: boolean]; drop: [] }>()
  const editor = inject(ENTRY_EDITOR)!
  const parts = composer(editor)
  const { t } = useLocaleText()

  const title = computed(
    () => parts.first(props.release, 'TITLE')?.text || t('wiki.version.untitledProduct'),
  )
  const cover = computed(() => parts.first(props.release, 'COVER')?.media ?? null)
  const date = computed(() => {
    const value = parts.first(props.release, 'RELEASE_DATE')
    return value?.date ? dateText(value.date, value.date_precision) : ''
  })
  const version = computed(() => {
    const code = parts
      .values(props.release, 'INCLUDED_GAME')
      .find(value => value.target?.id === props.game)?.code
    return code ? codeLabel('INCLUDED_GAME', code) : ''
  })
  const platforms = computed(() =>
    parts
      .values(props.release, 'PLATFORM')
      .flatMap(value => (value.code ? [codeLabel('PLATFORM', value.code)] : []))
      .join(t('wiki.qualifier.listSeparator')),
  )
  const rating = computed(() => {
    const code = parts.first(props.release, 'AGE_RATING')?.code
    return code ? codeLabel('AGE_RATING', code) : ''
  })
</script>

<template>
  <WikiEditorRow :label="title" :to="to" :state="state" :active="active">
    <AspectRatio :ratio="3 / 4" class="w-10 shrink-0 overflow-hidden rounded-sm bg-inset">
      <HikariImage
        v-if="cover"
        :src="cover"
        alt=""
        preset="small"
        class="size-full"
        image-class="size-full object-cover"
      />
    </AspectRatio>
    <Stack class="@container min-w-0 flex-1">
      <Inline
        gap="lg"
        align="center"
        :wrap="false"
        class="@max-2xl:flex-col @max-2xl:items-start @max-2xl:gap-0.5"
      >
        <Text
          size="sm"
          weight="medium"
          lang="ja"
          :class="cn('min-w-0 flex-1', state === 'deleted' && 'line-through')"
        >
          {{ title }}
        </Text>
        <Stack gap="none" class="w-44 shrink-0 @max-2xl:w-auto @max-2xl:flex-row @max-2xl:gap-3">
          <Text v-if="date" size="sm" class="tabular-nums @max-2xl:text-xs @max-2xl:text-muted">
            {{ date }}
          </Text>
          <Text v-if="version" size="xs" tone="muted">{{ version }}</Text>
        </Stack>
        <Stack gap="none" class="w-36 shrink-0 @max-2xl:w-auto @max-2xl:flex-row @max-2xl:gap-3">
          <Text v-if="platforms" size="sm" class="@max-2xl:text-xs @max-2xl:text-muted">
            {{ platforms }}
          </Text>
          <Text v-if="rating" size="xs" tone="muted">{{ rating }}</Text>
        </Stack>
      </Inline>
    </Stack>
    <template #menu>
      <WikiGameReleaseMenu
        :release="release"
        :deleted="state === 'deleted'"
        :deletable="deletable"
        @erase="on => emit('erase', on)"
        @drop="emit('drop')"
      />
    </template>
  </WikiEditorRow>
</template>

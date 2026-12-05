<script setup lang="ts">
  import { IconButton, Inline, Input, Select, Stack, Text } from '@hina-ui/vue'
  import { X } from '@lucide/vue'
  import type { ValueDraft } from '~/features/wiki/editor/draft'
  import type { ExtraKind } from '~/features/wiki/editor/inputs'

  defineOptions({ name: 'WikiFieldExtras' })

  const model = defineModel<ValueDraft>({ required: true })
  const extras = defineModel<ExtraKind[]>('extras', { required: true })

  const patch = (fields: Partial<ValueDraft>) => (model.value = { ...model.value, ...fields })
  const kinds = codeOptions('songKind')
  const { t } = useLocaleText()

  function drop(kind: ExtraKind) {
    extras.value = extras.value.filter(item => item !== kind)
    if (kind === 'reading') patch({ reading: null })
    if (kind === 'song') patch({ song: null, song_kind: null })
    if (kind === 'archive') patch({ archive_url: null })
  }
</script>

<template>
  <Stack v-if="extras.length" gap="xs">
    <Inline v-if="extras.includes('reading')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('common.pronunciation') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <Input
          :model-value="model.reading ?? ''"
          :aria-label="t('common.pronunciation')"
          class="min-w-0 flex-1"
          @update:model-value="value => patch({ reading: String(value) })"
        />
        <IconButton
          :label="t('wiki.field.extra.dropReading')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('reading')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
    <Inline v-if="extras.includes('song')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('common.song') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <Inline gap="sm" align="center" :wrap="false" class="min-w-0 flex-1">
          <Input
            :model-value="model.song ?? ''"
            :aria-label="t('wiki.field.extra.songName')"
            :placeholder="t('wiki.field.extra.songName')"
            lang="ja"
            class="min-w-0 flex-1"
            @update:model-value="value => patch({ song: String(value) })"
          />
          <Select
            :model-value="model.song_kind"
            :options="kinds"
            :aria-label="t('wiki.field.extra.songKind')"
            :placeholder="t('wiki.field.extra.kind')"
            class="w-28 shrink-0"
            @update:model-value="value => patch({ song_kind: value ? String(value) : null })"
          />
        </Inline>
        <IconButton
          :label="t('wiki.field.extra.dropSong')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('song')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
    <Inline v-if="extras.includes('archive')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('wiki.field.extra.archive') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <Input
          :model-value="model.archive_url ?? ''"
          type="url"
          placeholder="https://"
          :aria-label="t('wiki.field.extra.archive')"
          class="min-w-0 flex-1"
          @update:model-value="value => patch({ archive_url: String(value) })"
        />
        <IconButton
          :label="t('wiki.field.extra.dropArchive')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('archive')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
  </Stack>
</template>

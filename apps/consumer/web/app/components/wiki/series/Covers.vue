<script setup lang="ts">
  import { AspectRatio, Card, Inline, SimpleGrid, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import { entryState } from '~/features/wiki/editor/draft'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiSeriesCovers' })

  const props = defineProps<{ volumes: number[]; current: number | null; base: string }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const { t } = useLocaleText()
  const parts = composer(editor)
  const owner = (statement: number) => editor.statements.value.get(statement)?.entry
  const booksOf = (volume: number) =>
    parts
      .entriesOf('BOOK')
      .filter(book => parts.first(book.id, 'INCLUDED_VOLUME')?.target?.id === volume)
  const coverOf = (volume: number) =>
    booksOf(volume)
      .map(book => parts.first(book.id, 'COVER')?.media ?? null)
      .find(Boolean) ?? null
  const touched = (volume: number) =>
    [volume, ...booksOf(volume).map(book => book.id)].some(id =>
      entryState(editor.draft.value, owner, id),
    )
</script>

<template>
  <SimpleGrid min="6.5rem" gap="sm">
    <Card
      v-for="id in props.volumes"
      :key="id"
      :as="NuxtLink"
      :to="{ path: `${base}/${id}`, query: route.query }"
      :padded="false"
      :aria-current="id === current ? 'true' : undefined"
      :class="
        cn('hn-state-layer hn-interactive overflow-hidden', id === current && 'ring-2 ring-accent')
      "
    >
      <AspectRatio :ratio="3 / 4" class="bg-inset">
        <HikariImage
          v-if="coverOf(id)"
          :src="coverOf(id)"
          alt=""
          preset="small"
          class="size-full"
          image-class="size-full object-cover"
        />
      </AspectRatio>
      <Stack gap="none" class="px-2 py-1.5">
        <Inline gap="xs" align="baseline" :wrap="false" class="min-w-0">
          <Text size="xs" weight="medium" class="shrink-0">
            {{ parts.first(id, 'VOLUME_NUMBER')?.text || t('wiki.volume.noNumber') }}
          </Text>
          <Text v-if="touched(id)" size="xs" class="shrink-0 text-accent-text">
            {{ t('wiki.volume.changed') }}
          </Text>
        </Inline>
        <Text size="xs" tone="muted" lang="ja" truncate>
          {{ parts.first(id, 'TITLE')?.text || t('wiki.volume.untitled') }}
        </Text>
      </Stack>
    </Card>
  </SimpleGrid>
</template>

<script setup lang="ts">
  import { AspectRatio, Card, Empty, Panel, SimpleGrid, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { composer } from '~/features/wiki/editor/compose'
  import type { EditableEntry } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiGameImages' })

  defineProps<{ game: EditableEntry }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const parts = composer(editor)
  const { t } = useLocaleText()
  const releases = computed(() => parts.entriesOf('PRODUCT'))
  const cover = computed(() =>
    editor.definitions.value.get('PRODUCT')?.properties.find(item => item.property === 'COVER'),
  )
  const samples = computed(() =>
    editor.definitions.value.get('GAME')?.properties.find(item => item.property === 'SAMPLE_IMAGE'),
  )
  const logo = computed(() =>
    editor.definitions.value.get('GAME')?.properties.find(item => item.property === 'TITLE_LOGO'),
  )
</script>

<template>
  <Panel :title="t('wiki.game.covers')">
    <template v-if="cover?.clauses.length" #actions>
      <WikiFieldRule :label="t('common.cover')" :clauses="cover.clauses" />
    </template>
    <Empty v-if="!releases.length" :title="t('wiki.release.empty')" />
    <SimpleGrid v-else min="9rem" gap="md">
      <Card
        v-for="release in releases"
        :key="release.id"
        :as="NuxtLink"
        :to="{ path: `/entries/${game.id}/edit/releases/${release.id}`, query: route.query }"
        :padded="false"
        class="hn-state-layer hn-interactive overflow-hidden"
      >
        <AspectRatio :ratio="3 / 4" class="bg-inset">
          <HikariImage
            v-if="parts.first(release.id, 'COVER')?.media"
            :src="parts.first(release.id, 'COVER')!.media"
            alt=""
            preset="small"
            class="size-full"
            image-class="size-full object-cover"
          />
        </AspectRatio>
        <Text size="xs" tone="muted" lang="ja" truncate class="block px-2 py-1.5">
          {{ parts.first(release.id, 'TITLE')?.text || t('wiki.game.newRelease') }}
        </Text>
      </Card>
    </SimpleGrid>
  </Panel>
  <Panel v-if="logo" :title="t('wiki.game.logo')">
    <template v-if="logo.clauses.length" #actions>
      <WikiFieldRule :label="t('wiki.game.logo')" :clauses="logo.clauses" />
    </template>
    <WikiFieldProperty bare :entry="game.id" :definition="logo" :label="t('wiki.game.logo')" />
  </Panel>
  <Panel v-if="samples" :title="t('wiki.game.samples')">
    <template v-if="samples.clauses.length" #actions>
      <WikiFieldRule :label="t('wiki.game.samples')" :clauses="samples.clauses" />
    </template>
    <WikiFieldProperty
      bare
      :entry="game.id"
      :definition="samples"
      :label="t('wiki.game.samples')"
    />
  </Panel>
</template>

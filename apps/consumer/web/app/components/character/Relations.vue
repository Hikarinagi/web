<script setup lang="ts">
  import { Heading, Inline, Link, SegmentedControl, Stack, Tag } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { CharacterPageData } from '~~/server/api/pages/characters/[id].get'
  import { SPOILER_LEVELS, spoilerLabel, type SpoilerLevel } from '~/features/wiki/spoiler'

  defineOptions({ name: 'CharacterRelations' })
  const props = defineProps<{
    character: CharacterPageData['character']
    level: SpoilerLevel
  }>()

  const { t } = useLocaleText()
  const route = useRoute()
  const levels = SPOILER_LEVELS.map(value => ({
    value,
    label: t(`entity.character.reveal.${value}`),
  }))
  const chosen = computed({
    get: () => props.level,
    set: (value: SpoilerLevel) =>
      void navigateTo(
        { query: { ...route.query, spoiler: value === 'NONE' ? undefined : value } },
        { replace: true },
      ),
  })
</script>

<template>
  <Stack v-if="character.relations.length || character.concealed || level !== 'NONE'" gap="sm">
    <Inline justify="between" align="center" gap="md">
      <Heading :level="2" class="text-lg">{{ t('entity.character.samePerson') }}</Heading>
      <SegmentedControl
        v-if="character.concealed || level !== 'NONE'"
        v-model="chosen"
        :options="levels"
        size="sm"
        :aria-label="t('entity.character.spoiler')"
      />
    </Inline>
    <Inline v-if="character.relations.length" gap="md">
      <Inline
        v-for="relation in character.relations"
        :key="relation.character_id"
        gap="xs"
        align="center"
        :wrap="false"
      >
        <Link :as="NuxtLink" :to="`/characters/${relation.character_id}`" lang="ja">
          {{ relation.name }}
        </Link>
        <Tag v-if="relation.spoiler !== 'NONE'" tone="warning" size="sm">
          {{ spoilerLabel(relation.spoiler) }}
        </Tag>
      </Inline>
    </Inline>
  </Stack>
</template>

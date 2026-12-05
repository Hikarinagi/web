<script setup lang="ts">
  import { Button as HnButton, Inline } from '@hina-ui/vue'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'

  defineOptions({ name: 'GalgameCast' })
  defineProps<{ characters: GalgamePageData['characters']; galgameId: number }>()

  const { t } = useLocaleText()
  const COLLAPSED = 9
  const all = ref(false)
</script>

<template>
  <EntrySectionHead id="cast" :title="t('galgame.section.cast')" :count="characters.length">
    <template #actions>
      <HnButton
        v-if="characters.length > COLLAPSED"
        variant="ghost"
        tone="neutral"
        size="sm"
        class="hidden sm:inline-flex"
        @click="all = !all"
      >
        {{ all ? t('common.collapse') : t('common.viewAll') }}
      </HnButton>
    </template>
  </EntrySectionHead>
  <ScrollRail class="-mx-4 -my-1 sm:-mx-1">
    <Inline
      gap="sm"
      :wrap="false"
      class="w-max px-4 py-1 sm:grid sm:w-full sm:grid-cols-2 sm:px-1 xl:grid-cols-3"
    >
      <GalgameCastCard
        v-for="(item, index) in characters"
        :key="`${item.role}-${item.character.id}`"
        :item="item"
        :galgame-id="galgameId"
        :class="cn('w-(--card-cast) shrink-0 sm:w-auto', !all && index >= COLLAPSED && 'sm:hidden')"
      />
    </Inline>
  </ScrollRail>
</template>

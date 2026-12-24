<script setup lang="ts">
  import { Center } from '@hina-ui/vue'
  import type { NavArt } from '~/features/layout/cards'

  defineOptions({ name: 'LayoutNavArt' })
  defineProps<{ art?: NavArt; icon?: Component; compact?: boolean }>()
</script>

<template>
  <LayoutNavArtCover v-if="art?.kind === 'cover'" :image="art.image" />
  <LayoutNavArtStrip v-else-if="art?.kind === 'strip'" :covers="art.covers" />
  <LayoutNavArtWall v-else-if="art?.kind === 'wall'" :covers="art.covers" />
  <LayoutNavArtPodium v-else-if="art?.kind === 'podium'" :items="art.items" />
  <LayoutNavArtCalendar
    v-else-if="art?.kind === 'calendar'"
    :date="art.date"
    :covers="art.covers"
    :compact="compact"
  />
  <Center v-else-if="icon" class="size-full text-faint">
    <component :is="icon" :class="compact ? 'size-5!' : 'size-8!'" />
  </Center>
</template>

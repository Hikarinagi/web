<script setup lang="ts">
  import { Grid, NavLink, Text } from '@hina-ui/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'

  defineOptions({ name: 'LightNovelOutlineList' })
  const props = defineProps<{
    volumeId: number
    chapters: ApiData<'/api/v3/light-novel-volumes/{id}/outline', 'get'>
  }>()

  const { requireLogin } = useAuthGate()
  const read = (index: number) => {
    if (!requireLogin()) return
    void navigateTo(`/light-novel-volumes/${props.volumeId}/read?toc=${index}`, {
      open: { target: '_blank' },
    })
  }
</script>

<template>
  <Grid
    :cols="1"
    gap="none"
    class="gap-x-6 sm:auto-cols-fr sm:grid-flow-col sm:grid-rows-(--rows-2) lg:grid-rows-(--rows-3)"
    :style="{
      '--rows-2': `repeat(${Math.ceil(chapters.length / 2)}, auto)`,
      '--rows-3': `repeat(${Math.ceil(chapters.length / 3)}, auto)`,
    }"
  >
    <NavLink
      v-for="(chapter, order) in chapters"
      :key="chapter.index"
      as="button"
      type="button"
      class="text-fg"
      @click="read(chapter.index)"
    >
      <template #icon>
        <Text as="span" size="sm" tone="faint" class="tabular-nums" aria-hidden="true">
          {{ String(order + 1).padStart(2, '0') }}
        </Text>
      </template>
      <Text as="span" size="inherit" tone="inherit" :class="chapter.depth > 1 ? 'ps-4' : undefined">
        {{ chapter.title }}
      </Text>
    </NavLink>
  </Grid>
</template>

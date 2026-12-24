<script setup lang="ts">
  import { Grid } from '@hina-ui/vue'
  import type { HikariImageSource } from '~/utils/media/image'

  defineOptions({ name: 'LayoutNavArtWall' })
  defineProps<{ covers: HikariImageSource[] }>()
</script>

<template>
  <Grid
    gap="none"
    class="absolute -inset-x-4 -top-6 -rotate-12 grid-cols-4 gap-1.5 mask-b-from-70% mask-b-to-100%"
  >
    <HikariImage
      v-for="(cover, index) in covers"
      :key="index"
      :src="cover"
      alt=""
      :lazy="false"
      :ratio="2 / 3"
      :processing="{ width: 120, quality: 80, fit: 'cover' }"
      :class="cn('overflow-hidden rounded-sm', index % 2 && 'translate-y-3')"
      image-class="object-cover"
    />
  </Grid>
</template>

<script setup lang="ts">
  import { Grid } from '@hina-ui/vue'
  import type { HikariImageSource } from '~/utils/media/image'

  defineOptions({ name: 'LayoutNavArtStrip' })
  defineProps<{ covers: HikariImageSource[] }>()
</script>

<template>
  <Grid gap="none" class="absolute inset-0 auto-cols-fr grid-flow-col grid-cols-none gap-0.5">
    <HikariImage
      v-for="(cover, index) in covers"
      :key="index"
      :src="cover"
      alt=""
      :lazy="false"
      :processing="{ width: 160, quality: 82, fit: 'cover' }"
      class="size-full"
      image-class="size-full object-cover object-top"
    />
  </Grid>
</template>

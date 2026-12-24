<script setup lang="ts">
  import type { HikariImageSource } from '~/utils/media/image'

  defineOptions({ name: 'LayoutNavArtCover' })
  defineProps<{ image: HikariImageSource }>()
</script>

<template>
  <HikariImage
    :src="image"
    alt=""
    :lazy="false"
    :processing="{ width: 480, quality: 82, fit: 'cover' }"
    class="absolute inset-0 size-full"
    image-class="size-full object-cover object-top"
  />
</template>

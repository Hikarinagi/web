<script setup lang="ts">
  import { AspectRatio } from '@hina-ui/vue'
  import { ENTITY_FALLBACK_IMAGE } from '~/features/entity/entity'
  import type { ValueDraft } from '~/features/wiki/editor/draft'

  defineOptions({ name: 'WikiWorkCastAvatar' })

  defineProps<{ image: ValueDraft['media']; name: string }>()
</script>

<template>
  <AspectRatio :ratio="1" class="w-8 shrink-0 overflow-hidden rounded-full bg-inset">
    <HikariImage
      :src="image ?? ''"
      :alt="name"
      preset="small"
      :processing="{ gravity: 'face' }"
      :fallback-src="ENTITY_FALLBACK_IMAGE"
      fallback-image-class="size-full object-cover"
      class="size-full"
      image-class="size-full object-cover object-top"
    />
  </AspectRatio>
</template>

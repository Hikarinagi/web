<script setup lang="ts">
  import { Center } from '@hina-ui/vue'
  import { Gift } from '@lucide/vue'
  import type { BackendLotteryPrize } from '~/features/lottery/lottery'

  defineProps<{ prize: BackendLotteryPrize }>()
</script>

<template>
  <Center class="relative isolate aspect-square shrink-0 overflow-hidden rounded-lg bg-subtle">
    <template v-if="prize.image">
      <HikariImage
        :src="prize.image"
        alt=""
        aria-hidden="true"
        :preview="false"
        :skeleton="false"
        :thumbhash="false"
        preset="small"
        class="absolute! inset-0 -z-10 size-full scale-125 opacity-60 blur-md"
        image-class="size-full object-cover"
      />
      <HikariImage
        :src="prize.image"
        :alt="prize.name"
        :preview="false"
        preset="small"
        class="size-full"
        image-class="size-full object-contain"
      />
    </template>
    <HikariImage
      v-else-if="prize.decoration"
      :src="prize.decoration.image.src"
      :alt="prize.name"
      :preview="false"
      :skeleton="false"
      class="size-full"
      image-class="size-full object-contain"
      preset="small"
    />
    <HikariPoint v-else-if="prize.kind === 'POINTS'" class="size-1/2" />
    <Gift v-else class="size-2/5 text-muted" />
  </Center>
</template>

<script setup lang="ts">
  import { Flex, Stack, Text } from '@hina-ui/vue'
  import type { HikariImageSource } from '~/utils/media/image'

  defineOptions({ name: 'LayoutNavArtPodium' })
  const props = defineProps<{ items: { title: string; cover?: HikariImageSource }[] }>()

  const SPOTS = [
    { rank: 2, look: 'w-7/24 pt-4' },
    { rank: 1, look: 'w-9/24 pt-1' },
    { rank: 3, look: 'w-6/24 pt-6' },
  ]
  const spots = computed(() =>
    SPOTS.flatMap(spot => {
      const item = props.items[spot.rank - 1]
      return item ? [{ ...spot, item }] : []
    }),
  )
</script>

<template>
  <Flex align="start" justify="center" class="absolute inset-0 gap-1.5 px-2">
    <Stack v-for="spot in spots" :key="spot.rank" gap="none" align="center" :class="spot.look">
      <Text
        size="xs"
        weight="bold"
        :class="
          cn('leading-tight tabular-nums', spot.rank === 1 ? 'text-accent-text' : 'text-muted')
        "
      >
        {{ spot.rank }}
      </Text>
      <HikariImage
        :src="spot.item.cover"
        alt=""
        :lazy="false"
        :ratio="2 / 3"
        :processing="{ width: 160, quality: 82, fit: 'cover' }"
        class="w-full overflow-hidden rounded-t-md bg-inset"
        image-class="object-cover object-top"
      />
    </Stack>
  </Flex>
</template>

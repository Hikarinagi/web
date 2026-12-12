<script setup lang="ts">
  import { Stack, Tag, Text } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { promoLink } from '~/features/promotion/link'
  import type { PromoFill } from '~/features/promotion/placement'
  import { cn } from '~/utils/cn'
  import type { FeedSidebarData } from '~~/server/features/feed/sidebar'

  defineOptions({ name: 'FeedSidebarCarouselFrame' })
  const props = defineProps<{
    frame: NonNullable<FeedSidebarData['carousel']>['items'][number] | PromoFill
    spot?: string | null
    active: boolean
    dots: boolean
  }>()

  const { t } = useLocaleText()
  const fill = computed(() => ('token' in props.frame ? props.frame : null))
  const shown = computed(() => {
    const { frame } = props
    if ('token' in frame) {
      const { creative } = frame
      return {
        image: creative.assets.wide,
        title: creative.title,
        description: creative.description,
        link: promoLink(frame.token, creative),
      }
    }
    return {
      image: frame.image,
      title: frame.title,
      description: frame.description,
      link: { to: frame.link, target: frame.open_in_new ? '_blank' : undefined },
    }
  })
  const root = useTemplateRef<ComponentPublicInstance>('root')
  usePromoView(root, () => [fill.value?.token, props.spot], { active: () => props.active })
</script>

<template>
  <NuxtLink
    ref="root"
    v-bind="shown.link"
    class="relative block h-full min-w-0 shrink-0 grow-0 basis-full"
  >
    <HikariImage
      :src="shown.image"
      :alt="shown.title ?? ''"
      class="size-full"
      image-class="size-full object-cover"
      :processing="{ w: 720, q: 85 }"
      :skeleton="false"
    />
    <Stack
      gap="none"
      :class="
        cn(
          'absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/35 to-transparent pt-10 pb-2.5 pl-3',
          dots ? 'pr-12' : 'pr-3',
        )
      "
    >
      <Text size="sm" weight="semibold" class="line-clamp-1 text-white">
        {{ shown.title }}
      </Text>
      <Text v-if="shown.description" size="xs" class="line-clamp-1 text-white/85">
        {{ shown.description }}
      </Text>
    </Stack>
    <Tag v-if="fill?.labeled" class="pointer-events-none absolute top-2 left-2">
      {{ t('common.ad') }}
    </Tag>
  </NuxtLink>
</template>

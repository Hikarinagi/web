<script setup lang="ts">
  import { Ripple, Stack, Tag } from '@hina-ui/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import type { ComponentPublicInstance } from 'vue'
  import { NuxtLink } from '#components'
  import { galgameWork } from '~/features/landing/works'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { promoLink } from '~/features/promotion/link'
  import { cn } from '~/utils/cn'

  type Slide = ApiData<'/api/v3/landing/galgames', 'get'>['slides'][number]

  defineOptions({ name: 'LandingGalgameHeroSlide' })
  const props = defineProps<{ item: Slide; today: string; active: boolean }>()

  const label = computed(() =>
    props.item.work ? galgameWork(props.item.work).title : (props.item.title ?? undefined),
  )
  const link = computed(() => {
    const { item } = props
    const to = item.work ? galgameWork(item.work).to : item.link
    if (!to) return null
    const open_in_new = !item.work && item.open_in_new
    if (!item.promotion) {
      return {
        to,
        target: open_in_new ? '_blank' : undefined,
        rel: open_in_new ? 'noopener' : undefined,
      }
    }
    const { token, creative } = item.promotion
    return promoLink(token, {
      id: creative.id,
      link: to,
      direct_link: creative.direct_link,
      open_in_new,
    })
  })
  const bannerProcessing = { width: 1600, quality: 86, fit: 'scale-down' } as const
  const { t } = useLocaleText()
  const root = useTemplateRef<ComponentPublicInstance>('root')
  usePromoView(root, () => props.item.promotion?.token, {
    large: true,
    active: () => props.active,
  })
</script>

<template>
  <Stack
    ref="root"
    as="article"
    gap="none"
    :aria-label="label"
    class="relative isolate aspect-4/5 hn-interactive overflow-hidden rounded-2xl bg-canvas text-fg hn-press-lg sm:aspect-video lg:aspect-auto lg:h-(--landing-banner-height) [&:has([data-actions]_:active)]:[--hn-press-scale:1]"
  >
    <component
      :is="link ? NuxtLink : Stack"
      v-bind="link ?? {}"
      tabindex="-1"
      aria-hidden="true"
      :class="cn('absolute inset-0 isolate overflow-hidden', link && 'hn-state-layer')"
    >
      <Ripple v-if="link" />
      <HikariImage
        v-if="item.banner"
        :src="item.banner"
        alt=""
        :lazy="false"
        :processing="bannerProcessing"
        class="absolute inset-0"
        image-class="size-full object-cover"
      />
      <LandingGalgameHeroWall v-else :covers="item.wall" />
      <Stack
        gap="none"
        class="absolute inset-0 bg-linear-to-t from-canvas via-canvas/80 via-50% to-transparent to-85% sm:bg-linear-to-r sm:from-canvas/90 sm:via-canvas/40 sm:via-35% sm:to-transparent sm:to-60%"
      />
      <Stack
        gap="none"
        class="absolute inset-x-0 bottom-0 hidden h-2/5 bg-linear-to-t from-canvas/70 to-transparent sm:flex"
      />
    </component>
    <Tag
      v-if="item.promotion?.labeled"
      variant="solid"
      class="pointer-events-none absolute top-4 right-4"
    >
      {{ t('common.ad') }}
    </Tag>
    <Stack gap="lg" class="pointer-events-none relative mt-auto max-w-2xl p-5 sm:p-8 lg:p-12">
      <LandingGalgameHeroSlideWork
        v-if="item.work && link"
        :item="item.work"
        :description="item.description"
        :today="today"
        :link="link"
      />
      <LandingGalgameHeroSlideCustom v-else :item="item" :link="link" />
    </Stack>
    <Stack
      gap="none"
      aria-hidden="true"
      :class="
        cn(
          'pointer-events-none absolute inset-0 bg-canvas transition-opacity duration-500',
          active ? 'opacity-0' : 'opacity-50',
        )
      "
    />
  </Stack>
</template>

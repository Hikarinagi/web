<script setup lang="ts">
  import { Button, Card, Center, Flex, IconButton, Inline, Stack } from '@hina-ui/vue'
  import { PROMO_SLOTS } from '@hikarinagi/shared'
  import { ChevronLeft, ChevronRight } from '@lucide/vue'
  import emblaCarouselVue from 'embla-carousel-vue'
  import type { ComponentPublicInstance } from 'vue'
  import { mergeFrames } from '~/features/promotion/placement'
  import { cn } from '~/utils/cn'
  import type { FeedSidebarData } from '~~/server/features/feed/sidebar'

  defineOptions({ name: 'FeedSidebarCarousel' })
  const props = defineProps<{ carousel: NonNullable<FeedSidebarData['carousel']> }>()

  const { t } = useLocaleText()
  const ads = computed(() => props.carousel.fills.filter(fill => fill.creative.assets.wide))
  const frames = computed(() =>
    mergeFrames(props.carousel.items, ads.value, PROMO_SLOTS.FEED_CAROUSEL.frames),
  )
  const multi = computed(() => frames.value.length > 1)
  const dotsShown = computed(() => props.carousel.show_dots && multi.value)

  const [emblaRef, emblaApi] = emblaCarouselVue({ loop: true, align: 'center' })
  function setViewport(el: Element | ComponentPublicInstance | null) {
    emblaRef.value = unrefElement(el as ComponentPublicInstance | null) as HTMLElement | undefined
  }
  const selected = ref(0)

  function sync() {
    const api = emblaApi.value
    if (!api) return
    selected.value = api.selectedScrollSnap()
  }
  watch(emblaApi, api => {
    if (!api) return
    sync()
    api.on('select', sync).on('reInit', sync)
  })

  const root = ref<ComponentPublicInstance>()
  const hovered = useElementHover(() => unrefElement(root))
  const reduced = usePreferredReducedMotion()
  const { pause, resume } = useIntervalFn(
    () => emblaApi.value?.scrollNext(),
    () => props.carousel.interval,
    { immediate: false },
  )
  onMounted(() =>
    watchEffect(() => {
      if (props.carousel.autoplay && multi.value && !hovered.value && reduced.value !== 'reduce') {
        resume()
      } else {
        pause()
      }
    }),
  )

  const navBtn = 'pointer-events-auto size-7 bg-surface/85 shadow-md'
  const navShell = 'pointer-events-none absolute inset-y-0 transition-opacity duration-200'
</script>

<template>
  <Stack
    ref="root"
    gap="none"
    class="relative"
    :data-promo-slot="ads.length ? 'FEED_CAROUSEL' : undefined"
  >
    <Card :ref="setViewport" :padded="false" class="aspect-video rounded-2xl">
      <Flex class="h-full">
        <FeedSidebarCarouselFrame
          v-for="(frame, i) in frames"
          :key="'token' in frame ? frame.token : frame.id"
          :frame="frame"
          :spot="i === 0 ? carousel.token : null"
          :active="selected === i"
          :dots="dotsShown"
        />
      </Flex>
    </Card>

    <template v-if="carousel.show_arrows && multi">
      <Center :class="cn(navShell, 'left-2', hovered ? 'opacity-100' : 'opacity-0')">
        <IconButton
          :label="t('common.image.prev')"
          :tooltip="false"
          size="sm"
          pill
          :class="navBtn"
          @click="emblaApi?.scrollPrev()"
        >
          <ChevronLeft />
        </IconButton>
      </Center>
      <Center :class="cn(navShell, 'right-2', hovered ? 'opacity-100' : 'opacity-0')">
        <IconButton
          :label="t('common.image.next')"
          :tooltip="false"
          size="sm"
          pill
          :class="navBtn"
          @click="emblaApi?.scrollNext()"
        >
          <ChevronRight />
        </IconButton>
      </Center>
    </template>

    <Inline
      v-if="dotsShown"
      gap="none"
      class="pointer-events-none absolute right-3 bottom-3 gap-1.5"
    >
      <Button
        v-for="(frame, i) in frames"
        :key="'token' in frame ? frame.token : frame.id"
        variant="ghost"
        tone="neutral"
        :aria-label="t('common.image.index', { index: i + 1 })"
        :class="
          cn(
            'pointer-events-auto size-1.5 rounded-full p-0 shadow',
            selected === i ? 'bg-white' : 'bg-white/50',
          )
        "
        @click="emblaApi?.scrollTo(i)"
      />
    </Inline>
  </Stack>
</template>

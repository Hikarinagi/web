<script setup lang="ts">
  import { IconButton, Stack, Tag } from '@hina-ui/vue'
  import { X } from '@lucide/vue'
  import { AnimatePresence, motion } from 'motion-v'
  import type { ComponentPublicInstance } from 'vue'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { promoLink } from '~/features/promotion/link'
  import type { PromoFill } from '~/features/promotion/placement'
  import { closePromo, isPromoClosed } from '~/features/promotion/report'
  import { TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'PromotionBanner' })

  const props = defineProps<{ fill: PromoFill; spot?: string | null }>()

  const { t } = useLocaleText()
  const image = computed(() => props.fill.creative.assets.banner)
  const visible = computed(() => Boolean(image.value) && !isPromoClosed(props.fill.creative.id))
  const link = computed(() => promoLink(props.fill.token, props.fill.creative))

  const aspectStyle = computed(() => {
    const { width, height } = image.value ?? {}
    return width && height ? { aspectRatio: `${width} / ${height}` } : undefined
  })

  const inner = useTemplateRef<ComponentPublicInstance>('inner')
  const exitSpacing = ref<Record<string, string>>({})
  usePromoView(inner, () => (visible.value ? [props.fill.token, props.spot] : null))

  function gapCollapse(): Record<string, string> {
    const item = unrefElement(inner)?.parentElement
    const container = item?.parentElement
    if (!item || !container || container.children.length < 2) return {}

    const gap = Number.parseFloat(getComputedStyle(container).rowGap)
    if (!Number.isFinite(gap) || gap <= 0) return {}

    return item.nextElementSibling ? { marginBottom: `-${gap}px` } : { marginTop: `-${gap}px` }
  }

  const exitTo = computed(() => ({ height: 0, opacity: 0, ...exitSpacing.value }))

  async function close() {
    exitSpacing.value = gapCollapse()
    await nextTick()
    closePromo(props.fill.token, props.fill.creative.id)
  }
</script>

<template>
  <AnimatePresence :initial="false">
    <motion.div
      v-if="visible"
      key="banner"
      :exit="exitTo"
      :transition="TRANSITION"
      class="overflow-hidden"
    >
      <Stack ref="inner" gap="none" class="relative">
        <NuxtLink
          v-bind="link"
          class="block overflow-hidden rounded-2xl border border-line"
          :style="aspectStyle"
        >
          <HikariImage
            :src="image"
            :alt="fill.creative.title ?? ''"
            :class="aspectStyle ? 'size-full' : 'w-full'"
            :image-class="aspectStyle ? 'size-full object-cover' : 'h-auto w-full'"
            :skeleton="false"
          />
        </NuxtLink>

        <Tag v-if="fill.labeled" class="pointer-events-none absolute bottom-2 left-2 z-1">
          {{ t('common.ad') }}
        </Tag>

        <IconButton
          v-if="fill.dismissible"
          :label="fill.labeled ? t('promotion.close') : t('common.close')"
          variant="solid"
          tone="neutral"
          size="sm"
          pill
          class="absolute top-2 right-2 z-1"
          @click="close"
        >
          <X />
        </IconButton>
      </Stack>
    </motion.div>
  </AnimatePresence>
</template>

<script setup lang="ts">
  import { Card, IconButton, Stack, Tag, Text } from '@hina-ui/vue'
  import { X } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { promoLink } from '~/features/promotion/link'
  import type { PromoFill } from '~/features/promotion/placement'
  import { closePromo, isPromoClosed } from '~/features/promotion/report'

  defineOptions({ name: 'PromotionRailCard' })
  const props = defineProps<{ fill: PromoFill; spot?: string | null }>()

  const { t } = useLocaleText()
  const creative = computed(() => props.fill.creative)
  const image = computed(() => creative.value.assets.wide)
  const visible = computed(() => Boolean(image.value) && !isPromoClosed(creative.value.id))
  const link = computed(() => promoLink(props.fill.token, creative.value))
  const imageProcessing = { width: 720, quality: 85 } as const
  const root = useTemplateRef<ComponentPublicInstance>('root')
  usePromoView(root, () => (visible.value ? [props.fill.token, props.spot] : null))
</script>

<template>
  <Card
    v-if="visible"
    ref="root"
    :padded="false"
    class="group/card relative aspect-video rounded-2xl"
  >
    <NuxtLink v-bind="link" class="relative block size-full">
      <HikariImage
        :src="image"
        :alt="creative.title ?? ''"
        class="size-full"
        image-class="size-full object-cover"
        :processing="imageProcessing"
        :skeleton="false"
      />
      <Stack
        gap="none"
        class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/35 to-transparent pt-10 pr-3 pb-2.5 pl-3"
      >
        <Text size="sm" weight="semibold" class="line-clamp-1 text-white">
          {{ creative.title }}
        </Text>
        <Text v-if="creative.description" size="xs" class="line-clamp-1 text-white/85">
          {{ creative.description }}
        </Text>
      </Stack>
    </NuxtLink>
    <Tag v-if="fill.labeled" class="pointer-events-none absolute top-2 left-2">
      {{ t('common.ad') }}
    </Tag>
    <IconButton
      v-if="fill.dismissible"
      :label="fill.labeled ? t('promotion.close') : t('common.close')"
      :tooltip="false"
      variant="solid"
      tone="neutral"
      size="sm"
      pill
      class="absolute top-2 right-2 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 focus-visible:opacity-100"
      @click="closePromo(fill.token, creative.id)"
    >
      <X />
    </IconButton>
  </Card>
</template>

<script setup lang="ts">
  import { NavLink } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { NuxtLink } from '#components'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import { promoLink } from '~/features/promotion/link'
  import type { PromoFill } from '~/features/promotion/placement'

  defineOptions({ name: 'PromotionNavItem' })
  const props = defineProps<{ fill: PromoFill; spot?: string | null }>()

  const creative = computed(() => props.fill.creative)
  const capsule = computed(() => creative.value.assets.capsule)
  const link = computed(() => promoLink(props.fill.token, creative.value))
  const root = useTemplateRef<ComponentPublicInstance>('root')
  usePromoView(root, () => [props.fill.token, props.spot])
</script>

<template>
  <NavLink ref="root" :as="NuxtLink" v-bind="link">
    <template v-if="capsule || creative.assets.logo" #icon>
      <HikariImage
        v-if="capsule"
        :src="capsule"
        :alt="creative.title ?? ''"
        class="h-8 w-auto"
        image-class="h-8 w-auto max-w-44 object-contain"
        :skeleton="false"
        :lazy="false"
      />
      <HikariImage
        v-else
        :src="creative.assets.logo"
        alt=""
        class="size-4"
        image-class="size-4 object-contain"
        :skeleton="false"
        :lazy="false"
      />
    </template>
    <template v-if="!capsule">{{ creative.title }}</template>
  </NavLink>
</template>

<script setup lang="ts">
  import { Inline, NavLink } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import {
    BookImage,
    BookOpen,
    BookUp,
    GamepadDirectional,
    MessagesSquare,
    Smartphone,
  } from '@lucide/vue'
  import type { ComponentPublicInstance } from 'vue'
  import type { HeaderNavIcon, HeaderNavItem } from '~/config/site'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import type { PromoFill } from '~/features/promotion/placement'
  import { cn } from '~/utils/cn'

  const props = defineProps<{ fills: PromoFill[]; token: string | null }>()

  const pill = useTemplateRef<ComponentPublicInstance>('pill')
  usePromoView(pill, () => (props.fills.length ? null : props.token), { edge: 'top' })

  const route = useRoute()
  const navItems = useHeaderNav()
  const { t } = useLocaleText()

  const navIconMap = {
    gamepad: GamepadDirectional,
    bookOpen: BookOpen,
    bookImage: BookImage,
    bookUp: BookUp,
    messagesSquare: MessagesSquare,
    smartphone: Smartphone,
  } satisfies Record<HeaderNavIcon, Component>

  function isActive(item: HeaderNavItem) {
    if (item.match === 'exact') return route.path === item.to

    return route.path === item.to || route.path.startsWith(`${item.to}/`)
  }
</script>

<template>
  <Inline
    as="nav"
    gap="none"
    align="center"
    :wrap="false"
    class="hidden lg:flex"
    :aria-label="t('layout.nav.desktop')"
  >
    <Inline
      ref="pill"
      gap="xs"
      align="center"
      :wrap="false"
      class="rounded-full border border-line bg-surface/42 p-1 shadow-xs backdrop-blur-xl backdrop-saturate-200"
    >
      <LayoutHeaderNavBadge v-for="item in navItems" :key="item.to" :badge="item.badge">
        <NavLink
          :as="NuxtLink"
          :to="item.to"
          :active="isActive(item)"
          :class="
            cn(
              'rounded-full ps-2.5 pe-2.5 font-medium xl:ps-3 xl:pe-3',
              isActive(item) && 'text-accent-text',
            )
          "
        >
          <template #icon>
            <component :is="navIconMap[item.icon]" aria-hidden="true" />
          </template>
          {{ t(item.label) }}
        </NavLink>
      </LayoutHeaderNavBadge>

      <PromotionNavItem
        v-for="(fill, index) in fills"
        :key="`promo-${fill.creative.id}`"
        :fill="fill"
        :spot="index ? null : token"
        data-promo-slot="NAV"
        :class="
          cn('rounded-full font-medium', fill.creative.assets.capsule ? 'ps-0 pe-0' : 'ps-3 pe-3')
        "
      />
    </Inline>
  </Inline>
</template>

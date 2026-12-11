<script setup lang="ts">
  import { Drawer, NavLink, Stack, Tag } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import {
    BookImage,
    BookOpen,
    BookUp,
    GamepadDirectional,
    MessagesSquare,
    Smartphone,
  } from '@lucide/vue'
  import type { HeaderNavIcon, HeaderNavItem } from '~/config/site'
  import type { PromoFill } from '~/features/promotion/placement'

  defineProps<{ fills: PromoFill[] }>()
  const open = defineModel<boolean>('open', { default: false })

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

  watch(
    () => route.fullPath,
    () => {
      open.value = false
    },
  )
</script>

<template>
  <Drawer
    v-model:open="open"
    :title="t('layout.header.menu')"
    side="start"
    size="sm"
    :header="false"
  >
    <template #content>
      <Stack as="nav" gap="xs" :aria-label="t('layout.header.mobileMenu')">
        <NavLink
          v-for="item in navItems"
          :key="item.to"
          :as="NuxtLink"
          :to="item.to"
          :active="isActive(item)"
          :class="isActive(item) ? 'text-accent-text' : undefined"
        >
          <template #icon>
            <component :is="navIconMap[item.icon]" aria-hidden="true" />
          </template>
          {{ t(item.label) }}
          <Tag v-if="item.badge" size="sm" :tone="item.badge.tone ?? 'accent'" class="ms-1.5">
            {{ t(item.badge.label) }}
          </Tag>
        </NavLink>

        <PromotionNavItem
          v-for="fill in fills"
          :key="`promo-${fill.creative.id}`"
          :fill="fill"
          data-promo-slot="NAV"
        />
      </Stack>
    </template>
    <template #footer>
      <LayoutSidebarFooter class="min-w-0 flex-1" />
    </template>
  </Drawer>
</template>

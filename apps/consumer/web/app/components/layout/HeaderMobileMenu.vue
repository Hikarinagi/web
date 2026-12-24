<script setup lang="ts">
  import { Drawer, NavLink, Stack, Tag } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { ComponentPublicInstance } from 'vue'
  import { isNavActive, NAV_ICONS } from '~/features/layout/nav'
  import { useNavCards } from '~/features/layout/useNavCards'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import type { PromoFill } from '~/features/promotion/placement'

  const props = defineProps<{ fills: PromoFill[]; token: string | null }>()
  const open = defineModel<boolean>('open', { default: false })

  const nav = useTemplateRef<ComponentPublicInstance>('nav')
  usePromoView(nav, () => (props.fills.length ? null : props.token), {
    edge: 'bottom',
    active: open,
  })

  const { data: cards } = useNavCards()

  const route = useRoute()
  const router = useRouter()
  const navItems = useHeaderNav()
  const { t } = useLocaleText()

  function leave(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest('a')) open.value = false
  }

  watch(
    () => router.currentRoute.value.fullPath,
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
      <Stack ref="nav" as="nav" gap="xs" :aria-label="t('layout.header.mobileMenu')" @click="leave">
        <template v-for="item in navItems" :key="item.to">
          <NavLink
            :as="NuxtLink"
            :to="item.to"
            :active="route.path === item.to"
            :class="
              cn('font-semibold', isNavActive(item, route.path) ? 'text-accent-text' : 'text-fg')
            "
          >
            <template #icon>
              <component :is="NAV_ICONS[item.icon]" aria-hidden="true" />
            </template>
            {{ t(item.label) }}
            <template v-if="item.badge" #trailing>
              <Tag size="sm" :tone="item.badge.tone ?? 'accent'">{{ t(item.badge.label) }}</Tag>
            </template>
          </NavLink>
          <LayoutNavPages v-if="item.pages" :item="item" :data="cards" />
        </template>

        <PromotionNavItem
          v-for="(fill, index) in fills"
          :key="`promo-${fill.creative.id}`"
          :fill="fill"
          :spot="index ? null : token"
          data-promo-slot="NAV"
        />
      </Stack>
    </template>
    <template #footer>
      <LayoutSidebarFooter class="min-w-0 flex-1 ps-2.5 pe-2" />
    </template>
  </Drawer>
</template>

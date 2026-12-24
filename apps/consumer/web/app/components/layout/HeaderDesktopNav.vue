<script setup lang="ts">
  import {
    Center,
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuTrigger,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { ComponentPublicInstance } from 'vue'
  import type { HeaderNavItem } from '~/config/site'
  import { isNavActive, NAV_ICONS } from '~/features/layout/nav'
  import { useNavCards } from '~/features/layout/useNavCards'
  import { usePromoView } from '~/features/promotion/composables/usePromoView'
  import type { PromoFill } from '~/features/promotion/placement'
  import { cn } from '~/utils/cn'
  import { prepareNav } from './nav/custom'

  const props = defineProps<{ fills: PromoFill[]; token: string | null }>()

  const pill = useTemplateRef<ComponentPublicInstance>('pill')
  usePromoView(pill, () => (props.fills.length ? null : props.token), { edge: 'top' })

  const route = useRoute()
  const router = useRouter()
  const auth = useAuthStore()
  const navItems = useHeaderNav()
  const { t } = useLocaleText()

  const { data: cards, load } = useNavCards()

  const WAIT_MS = 1000
  const open = ref('')
  let wanted = ''
  let held = false
  let ready: Promise<unknown> | undefined

  function warm(item: HeaderNavItem) {
    ready = Promise.all([prepareNav([item], auth.user?.id), load()])
  }

  async function show(value: string) {
    if (value && held) return
    wanted = value
    if (value) await Promise.race([ready, new Promise(done => setTimeout(done, WAIT_MS))])
    if (wanted === value) open.value = value
  }

  function release() {
    held = false
    if (!open.value) wanted = ''
  }

  function tap(event: MouseEvent | PointerEvent, item: HeaderNavItem) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return
    event.preventDefault()
    event.stopImmediatePropagation()
    const pointer = 'pointerType' in event ? event.pointerType : ''
    if (pointer === 'touch') {
      warm(item)
      void show(open.value === item.to ? '' : item.to)
      return
    }
    held = pointer === 'mouse'
    void show('')
    void navigateTo(item.to)
  }

  async function enter(event: KeyboardEvent, item: HeaderNavItem) {
    if (!['ArrowDown', ' '].includes(event.key) || open.value === item.to) return
    event.preventDefault()
    event.stopImmediatePropagation()
    const id = (event.currentTarget as HTMLElement).getAttribute('aria-controls') ?? ''
    warm(item)
    await show(item.to)
    let frames = 0
    const focus = () => {
      const first = document.getElementById(id)?.querySelector<HTMLElement>('a')
      first?.focus()
      if (document.activeElement !== first && ++frames < 30) requestAnimationFrame(focus)
    }
    requestAnimationFrame(focus)
  }

  watch(
    () => router.currentRoute.value.fullPath,
    () => void show(''),
  )

  function look(item: HeaderNavItem) {
    return cn(
      'rounded-full ps-2.5 pe-2.5 transition-colors duration-200 xl:ps-3 xl:pe-3',
      isNavActive(item, route.path)
        ? 'bg-accent-soft text-accent-text data-[state=open]:bg-accent-soft'
        : 'text-muted hover:text-fg data-[state=open]:text-fg',
    )
  }
</script>

<template>
  <NavigationMenu
    ref="pill"
    :model-value="open"
    :label="t('layout.nav.desktop')"
    align="start"
    class="hidden lg:block"
    list-class="flex-nowrap rounded-full border border-line bg-surface/42 p-1 shadow-xs backdrop-blur-xl backdrop-saturate-200"
    viewport-class="mt-3 rounded-2xl"
    @update:model-value="show"
  >
    <NavigationMenuItem v-for="item in navItems" :key="item.to" :value="item.to">
      <template v-if="item.pages">
        <NavigationMenuTrigger
          v-bind="{ as: NuxtLink, to: item.to }"
          :aria-current="
            route.path === item.to ? 'page' : isNavActive(item, route.path) || undefined
          "
          :class="look(item)"
          @pointerenter="warm(item)"
          @pointerleave="release"
          @click.capture="tap($event, item)"
          @keydown="enter($event, item)"
        >
          <template #icon>
            <component :is="NAV_ICONS[item.icon]" class="max-xl:hidden" />
          </template>
          {{ t(item.label) }}
          <Center v-if="open === item.to" class="absolute inset-x-0 top-full h-5" />
        </NavigationMenuTrigger>
        <NavigationMenuContent class="w-max">
          <LayoutNavPanel :item="item" :data="cards" />
        </NavigationMenuContent>
      </template>
      <LayoutHeaderNavBadge v-else :badge="item.badge">
        <NavigationMenuLink
          :as="NuxtLink"
          :to="item.to"
          :active="isNavActive(item, route.path)"
          :class="look(item)"
        >
          <template #icon>
            <component :is="NAV_ICONS[item.icon]" class="max-xl:hidden" />
          </template>
          {{ t(item.label) }}
        </NavigationMenuLink>
      </LayoutHeaderNavBadge>
    </NavigationMenuItem>

    <NavigationMenuItem v-for="(fill, index) in fills" :key="`promo-${fill.creative.id}`">
      <PromotionNavItem
        :fill="fill"
        :spot="index ? null : token"
        data-promo-slot="NAV"
        :class="
          cn('rounded-full font-medium', fill.creative.assets.capsule ? 'ps-0 pe-0' : 'ps-3 pe-3')
        "
      />
    </NavigationMenuItem>
  </NavigationMenu>
</template>

import {
  BookImage,
  BookOpen,
  BookUp,
  CalendarDays,
  GamepadDirectional,
  House,
  LayoutGrid,
  MessagesSquare,
  Smartphone,
  Trophy,
} from '@lucide/vue'
import type { Component } from 'vue'
import type {
  HeaderNavCustom,
  HeaderNavIcon,
  HeaderNavItem,
  HeaderNavLink,
  HeaderNavPage,
} from '~/config/site'

export const NAV_ICONS = {
  gamepad: GamepadDirectional,
  bookOpen: BookOpen,
  bookImage: BookImage,
  bookUp: BookUp,
  messagesSquare: MessagesSquare,
  smartphone: Smartphone,
  house: House,
  layoutGrid: LayoutGrid,
  calendarDays: CalendarDays,
  trophy: Trophy,
} satisfies Record<HeaderNavIcon, Component>

export function isCustom(page: HeaderNavPage): page is HeaderNavCustom {
  return 'custom' in page
}

export function navLinks(item: HeaderNavItem): HeaderNavLink[] {
  return (item.pages ?? []).filter((page): page is HeaderNavLink => !isCustom(page))
}

export function isNavActive(item: HeaderNavItem, path: string) {
  if (item.match === 'exact') return path === item.to
  return [item.to, ...(item.also ?? [])].some(base => path === base || path.startsWith(`${base}/`))
}

export function navSection(items: readonly HeaderNavItem[], path: string) {
  return items.find(item => navLinks(item).some(page => page.to === path))
}

import type { Component } from 'vue'
import type { HeaderNavCustom, HeaderNavItem } from '~/config/site'
import { isCustom } from '~/features/layout/nav'
import type { BookshelfShelfKey } from '~/features/space/space'
import { prepareRecent } from '~/features/shelf/recent'
import ShelfItem from './shelf/Item.vue'

interface CustomItem {
  component: Component
  props: Record<string, unknown>
  prepare?: (user: number, missing: boolean) => Promise<void>
}

const shelf = (kind: BookshelfShelfKey): CustomItem => ({
  component: ShelfItem,
  props: { kind },
  prepare: (user, missing) => prepareRecent(kind, user, missing),
})

export const NAV_CUSTOM: Record<HeaderNavCustom['custom'], CustomItem> = {
  novelShelf: shelf('novel'),
  mangaShelf: shelf('manga'),
}

export async function prepareNav(
  items: readonly HeaderNavItem[],
  user: number | undefined,
  missing = false,
) {
  if (!user) return
  const pages = items.flatMap(item => item.pages ?? []).filter(isCustom)
  await Promise.all(pages.map(page => NAV_CUSTOM[page.custom].prepare?.(user, missing)))
}

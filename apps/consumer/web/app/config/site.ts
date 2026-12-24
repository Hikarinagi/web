import type { MessageKey } from '~~/i18n/keys'

export type HeaderNavIcon =
  | 'gamepad'
  | 'bookOpen'
  | 'bookImage'
  | 'bookUp'
  | 'messagesSquare'
  | 'smartphone'
  | 'house'
  | 'layoutGrid'
  | 'calendarDays'
  | 'trophy'

export type FeatureFlagKey = 'manga_section' | 'app_download'

export type HeaderNavBadgeTone = 'accent' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export interface HeaderNavBadge {
  label: MessageKey
  tone?: HeaderNavBadgeTone
}

export interface HeaderNavLink {
  label: MessageKey
  note: MessageKey
  to: string
  icon: HeaderNavIcon
}

export interface HeaderNavCustom {
  custom: 'novelShelf' | 'mangaShelf'
}

export type HeaderNavPage = HeaderNavLink | HeaderNavCustom

export interface HeaderNavItem {
  label: MessageKey
  to: string
  icon: HeaderNavIcon
  match: 'exact' | 'prefix'
  flag?: FeatureFlagKey
  desktopOnly?: boolean
  badge?: HeaderNavBadge
  also?: readonly string[]
  pages?: readonly HeaderNavPage[]
}

export type FooterSocialIcon = 'telegram' | 'github'

export interface FooterSocialItem {
  label: string
  href: string
  icon: FooterSocialIcon
}

export interface SiteConfig {
  name: string
  headerNav: readonly HeaderNavItem[]
  footerSocial: readonly FooterSocialItem[]
}

export const SITE_CONFIG = {
  name: 'Hikarinagi',
  headerNav: [
    {
      label: 'layout.nav.community',
      to: '/',
      icon: 'messagesSquare',
      match: 'exact',
    },
    {
      label: 'common.galgame',
      to: '/galgames',
      icon: 'gamepad',
      match: 'prefix',
      pages: [
        {
          label: 'layout.nav.page.home',
          note: 'layout.nav.note.galgame.home',
          to: '/galgames',
          icon: 'house',
        },
        {
          label: 'layout.nav.page.browse',
          note: 'layout.nav.note.galgame.browse',
          to: '/galgames/browse',
          icon: 'layoutGrid',
        },
        {
          label: 'common.releaseCalendar',
          note: 'layout.nav.note.galgame.calendar',
          to: '/galgames/calendar',
          icon: 'calendarDays',
        },
      ],
    },
    {
      label: 'layout.nav.lightNovel',
      to: '/light-novels',
      icon: 'bookOpen',
      match: 'prefix',
      also: ['/light-novel-volumes'],
      pages: [
        {
          label: 'layout.nav.page.home',
          note: 'layout.nav.note.lightNovel.home',
          to: '/light-novels',
          icon: 'house',
        },
        {
          label: 'layout.nav.page.browse',
          note: 'layout.nav.note.lightNovel.browse',
          to: '/light-novels/browse',
          icon: 'layoutGrid',
        },
        {
          label: 'layout.nav.page.ranking',
          note: 'layout.nav.note.lightNovel.ranking',
          to: '/light-novels/ranking',
          icon: 'trophy',
        },
        { custom: 'novelShelf' },
      ],
    },
    {
      label: 'layout.nav.manga',
      to: '/mangas',
      icon: 'bookImage',
      match: 'prefix',
      flag: 'manga_section',
      also: ['/manga-volumes'],
      pages: [
        {
          label: 'layout.nav.page.home',
          note: 'layout.nav.note.manga.home',
          to: '/mangas',
          icon: 'house',
        },
        {
          label: 'layout.nav.page.browse',
          note: 'layout.nav.note.manga.browse',
          to: '/mangas/browse',
          icon: 'layoutGrid',
        },
        {
          label: 'layout.nav.page.ranking',
          note: 'layout.nav.note.manga.ranking',
          to: '/mangas/ranking',
          icon: 'trophy',
        },
        { custom: 'mangaShelf' },
      ],
    },
    {
      label: 'common.contribute',
      to: '/contribute',
      icon: 'bookUp',
      match: 'prefix',
      desktopOnly: true,
    },
    {
      label: 'layout.nav.app',
      to: '/app',
      icon: 'smartphone',
      match: 'prefix',
      flag: 'app_download',
      desktopOnly: true,
      badge: { label: 'layout.nav.beta', tone: 'accent' },
    },
  ],
  footerSocial: [
    {
      label: 'Telegram',
      href: 'https://t.me/hikari_nagi',
      icon: 'telegram',
    },
    {
      label: 'GitHub',
      href: 'https://github.com/Hikarinagi',
      icon: 'github',
    },
  ],
} as const satisfies SiteConfig

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = SITE_CONFIG.headerNav
export const FOOTER_SOCIAL = SITE_CONFIG.footerSocial

import { WIKI_PERMISSIONS, WORKBENCH_PERMISSIONS, type PermissionCheck } from '@hikarinagi/shared'
import {
  BookAlert,
  BookCheck,
  BookImage,
  BookOpenText,
  Eye,
  FilePlus,
  FolderKanban,
  History,
  LayoutDashboard,
  NotebookPen,
  Search,
  ShieldCheck,
  Upload,
  UserPen,
} from '@lucide/vue'
import type { Component } from 'vue'
import type { MessageKey } from '~~/i18n/keys'
import { CHANGE_TITLES } from '~/features/wiki/changes'

export interface CreatorNavItem {
  label: MessageKey
  icon: Component
  to?: string
  filter?: string
  also?: string[]
  permission?: PermissionCheck
  find?: boolean
  unchecked?: boolean
}

export interface CreatorNavGroup {
  label?: MessageKey
  items: CreatorNavItem[]
}

export const CREATOR_NAV: CreatorNavGroup[] = [
  {
    items: [{ label: 'common.overview', to: '/create', icon: LayoutDashboard }],
  },
  {
    label: 'creator.nav.wiki',
    items: [
      { label: 'creator.nav.findEntry', icon: Search, find: true },
      { label: 'creator.nav.workbench', to: '/create/wiki', icon: NotebookPen },
      { label: 'common.newEntry', to: '/create/wiki/new', icon: FilePlus },
      { label: CHANGE_TITLES.all, to: '/create/wiki/changes', icon: History },
      {
        label: CHANGE_TITLES.unchecked,
        to: '/create/wiki/changes',
        filter: 'unchecked',
        icon: ShieldCheck,
        permission: WIKI_PERMISSIONS.PATROL,
        unchecked: true,
      },
      { label: CHANGE_TITLES.mine, to: '/create/wiki/changes', filter: 'mine', icon: UserPen },
      {
        label: CHANGE_TITLES.watched,
        to: '/create/wiki/changes',
        filter: 'watched',
        icon: Eye,
      },
      { label: 'common.editRules', to: '/create/wiki/rules', icon: BookOpenText },
    ],
  },
  {
    label: 'common.contribute',
    items: [
      { label: 'common.contribution.start', to: '/create/submit', icon: Upload },
      {
        label: 'common.contribution.mine',
        to: '/create/projects',
        also: ['/create/manga'],
        icon: FolderKanban,
      },
    ],
  },
  {
    label: 'creator.nav.review',
    items: [
      {
        label: 'common.contribution.novelReview',
        to: '/create/project-review',
        icon: BookCheck,
        permission: WORKBENCH_PERMISSIONS.REVIEW_NOVEL,
      },
      {
        label: 'common.contribution.mangaReview',
        to: '/create/manga-review',
        icon: BookImage,
        permission: WORKBENCH_PERMISSIONS.REVIEW_MANGA,
      },
      {
        label: 'common.contribution.mangaHeld',
        to: '/create/manga-held',
        icon: BookAlert,
        permission: WORKBENCH_PERMISSIONS.REVIEW_MANGA,
      },
    ],
  },
]

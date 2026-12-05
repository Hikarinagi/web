import {
  BookA,
  BookImage,
  BookOpen,
  Building2,
  GamepadDirectional,
  Gift,
  MessageSquareText,
  Newspaper,
  Star,
  User,
  UserSquare,
} from '@lucide/vue'
import type { Component } from 'vue'
import type { EntityCardType } from './types'

interface EntityCardMeta {
  label: string
  icon: Component
  searchPlaceholder: string
}

export const ENTITY_CARD_META: Record<EntityCardType, EntityCardMeta> = {
  galgame: {
    label: 'Galgame',
    icon: GamepadDirectional,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.galgame')
    },
  },
  light_novel: {
    get label() {
      return translate('code.contentType.light_novel')
    },
    icon: BookA,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.light_novel')
    },
  },
  light_novel_volume: {
    get label() {
      return translate('common.entityCard.light_novel_volume')
    },
    icon: BookOpen,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.light_novel_volume')
    },
  },
  manga: {
    get label() {
      return translate('code.contentType.manga')
    },
    icon: BookImage,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.manga')
    },
  },
  person: {
    get label() {
      return translate('common.entityCard.person')
    },
    icon: User,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.person')
    },
  },
  producer: {
    get label() {
      return translate('common.entityCard.producer')
    },
    icon: Building2,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.producer')
    },
  },
  character: {
    get label() {
      return translate('common.entityCard.character')
    },
    icon: UserSquare,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.character')
    },
  },
  article: {
    get label() {
      return translate('code.contentType.article')
    },
    icon: Newspaper,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.article')
    },
  },
  post: {
    get label() {
      return translate('code.contentType.post')
    },
    icon: MessageSquareText,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.post')
    },
  },
  galgame_rate: {
    get label() {
      return translate('common.entityCard.galgame_rate')
    },
    icon: Star,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.galgame_rate')
    },
  },
  light_novel_rate: {
    get label() {
      return translate('common.entityCard.light_novel_rate')
    },
    icon: Star,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.light_novel_rate')
    },
  },
  manga_rate: {
    get label() {
      return translate('common.entityCard.manga_rate')
    },
    icon: Star,
    get searchPlaceholder() {
      return translate('hikariEditor.entityCard.search.manga_rate')
    },
  },
  lottery: {
    get label() {
      return translate('lottery.name')
    },
    icon: Gift,
    get searchPlaceholder() {
      return translate('lottery.picker.search')
    },
  },
}

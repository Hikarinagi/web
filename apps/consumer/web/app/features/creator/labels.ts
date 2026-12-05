import {
  BookCopy,
  BookImage,
  BookOpen,
  BookText,
  Building2,
  FileImage,
  GamepadDirectional,
  Tag,
  User,
  VenetianMask,
} from '@lucide/vue'
import type { Component } from 'vue'
import type { MessageKey } from '~~/i18n/keys'

const labels = {
  GALGAME: 'creator.resourceType.GALGAME',
  LIGHT_NOVEL: 'creator.resourceType.LIGHT_NOVEL',
  LIGHT_NOVEL_VOLUME: 'creator.resourceType.LIGHT_NOVEL_VOLUME',
  MANGA: 'creator.resourceType.MANGA',
  MANGA_VOLUME: 'creator.resourceType.MANGA_VOLUME',
  MANGA_CHAPTER: 'creator.resourceType.MANGA_CHAPTER',
  PERSON: 'creator.resourceType.PERSON',
  PRODUCER: 'creator.resourceType.PRODUCER',
  CHARACTER: 'creator.resourceType.CHARACTER',
  TAG: 'creator.resourceType.TAG',
} satisfies Record<string, MessageKey>

export const RESOURCE_TYPE_LABEL: Record<string, MessageKey> = labels

const slugs = {
  GALGAME: 'galgame',
  LIGHT_NOVEL: 'light-novel',
  LIGHT_NOVEL_VOLUME: 'light-novel-volume',
  MANGA: 'manga',
  MANGA_VOLUME: 'manga-volume',
  MANGA_CHAPTER: 'manga-chapter',
  PERSON: 'person',
  PRODUCER: 'producer',
  CHARACTER: 'character',
  TAG: 'tag',
} satisfies Record<keyof typeof labels, string>

export const RESOURCE_SLUG: Record<string, string> = slugs

const icons = {
  GALGAME: GamepadDirectional,
  LIGHT_NOVEL: BookText,
  LIGHT_NOVEL_VOLUME: BookOpen,
  MANGA: BookImage,
  MANGA_VOLUME: BookCopy,
  MANGA_CHAPTER: FileImage,
  PERSON: User,
  PRODUCER: Building2,
  CHARACTER: VenetianMask,
  TAG: Tag,
} satisfies Record<keyof typeof labels, Component>

export const RESOURCE_TYPE_ICON: Record<string, Component> = icons

export const CHANGE_REQUEST_EVENT_META: Record<
  string,
  { label: MessageKey; tone: 'accent' | 'muted' | 'success' | 'danger' }
> = {
  CREATED: { label: 'creator.event.CREATED', tone: 'accent' },
  UPDATED: { label: 'creator.event.UPDATED', tone: 'accent' },
  COMMENTED: { label: 'creator.event.COMMENTED', tone: 'muted' },
  REJECTED: { label: 'creator.event.REJECTED', tone: 'danger' },
  APPROVED: { label: 'creator.event.APPROVED', tone: 'success' },
  AUTO_MERGED: { label: 'creator.event.AUTO_MERGED', tone: 'success' },
  CLOSED: { label: 'creator.event.CLOSED', tone: 'muted' },
  MERGED_INTO: { label: 'creator.event.MERGED_INTO', tone: 'success' },
  AUTO_MERGE_FAILED: { label: 'creator.event.AUTO_MERGE_FAILED', tone: 'danger' },
}

export const CHANGE_REQUEST_STATUS_META: Record<
  string,
  { label: MessageKey; tone: 'neutral' | 'success' | 'warning' | 'danger' }
> = {
  PENDING: { label: 'creator.changeStatus.PENDING', tone: 'warning' },
  MERGED: { label: 'creator.changeStatus.MERGED', tone: 'success' },
  REJECTED: { label: 'creator.changeStatus.REJECTED', tone: 'danger' },
  CLOSED: { label: 'creator.changeStatus.CLOSED', tone: 'neutral' },
}

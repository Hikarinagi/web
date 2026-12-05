import type { MessageKey } from '~~/i18n/keys'

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

export const PROJECT_STATUS_META: Record<string, { label: MessageKey; tone: Tone }> = {
  DRAFT: { label: 'workbench.projectStatus.ACTIVE', tone: 'accent' },
  ACTIVE: { label: 'workbench.projectStatus.ACTIVE', tone: 'accent' },
  REVIEW: { label: 'workbench.projectStatus.REVIEW', tone: 'warning' },
  PUBLISHED: { label: 'workbench.projectStatus.PUBLISHED', tone: 'success' },
  STALE: { label: 'workbench.projectStatus.STALE', tone: 'danger' },
  ARCHIVED: { label: 'workbench.projectStatus.ARCHIVED', tone: 'neutral' },
  HELD: { label: 'workbench.projectStatus.HELD', tone: 'warning' },
}

export const PROJECT_MODE_LABEL: Record<string, MessageKey> = {
  ENTRY: 'common.projectMode.ENTRY',
  TRANSLATION: 'common.projectMode.TRANSLATION',
}

export const PROJECT_ROLE_LABEL: Record<string, MessageKey> = {
  OWNER: 'workbench.role.OWNER',
  MANAGER: 'workbench.role.MANAGER',
  TRANSLATOR: 'workbench.role.TRANSLATOR',
  PROOFREADER: 'workbench.role.PROOFREADER',
  REVIEWER: 'workbench.role.REVIEWER',
}

export const MEMBER_ROLE_OPTIONS: { value: string; label: MessageKey }[] = [
  { value: 'MANAGER', label: 'workbench.role.MANAGER' },
  { value: 'TRANSLATOR', label: 'workbench.role.TRANSLATOR' },
  { value: 'PROOFREADER', label: 'workbench.role.PROOFREADER' },
  { value: 'REVIEWER', label: 'workbench.role.REVIEWER' },
]

export const SOURCE_TAG_LABEL: Record<string, MessageKey> = {
  emphasis: 'workbench.sourceTag.emphasis',
  tcy: 'workbench.sourceTag.tcy',
  link: 'workbench.sourceTag.link',
  anchor: 'workbench.sourceTag.anchor',
  image: 'workbench.sourceTag.image',
  ruby: 'workbench.sourceTag.ruby',
  break: 'workbench.sourceTag.break',
  style: 'workbench.sourceTag.style',
  other: 'workbench.sourceTag.other',
}

export const SEGMENT_STATE_META: Record<number, { label: MessageKey; tone: Tone }> = {
  0: { label: 'workbench.segmentState.untranslated', tone: 'neutral' },
  10: { label: 'workbench.segmentState.needsWork', tone: 'danger' },
  20: { label: 'workbench.segmentState.translated', tone: 'accent' },
  30: { label: 'workbench.segmentState.final', tone: 'success' },
}

export const TRANSLATION_QUALITY_LABEL: Record<string, MessageKey> = {
  HUMAN: 'workbench.quality.HUMAN',
  MACHINE_EDITED: 'workbench.quality.MACHINE_EDITED',
  MACHINE: 'workbench.quality.MACHINE',
}

export const PRETRANSLATION_STATUS_META: Record<string, { label: MessageKey; tone: Tone }> = {
  PENDING: { label: 'workbench.pretranslationStatus.PENDING', tone: 'neutral' },
  RUNNING: { label: 'workbench.pretranslationStatus.RUNNING', tone: 'accent' },
  DONE: { label: 'workbench.pretranslationStatus.DONE', tone: 'success' },
  FAILED: { label: 'workbench.pretranslationStatus.FAILED', tone: 'danger' },
  CANCELLED: { label: 'workbench.pretranslationStatus.CANCELLED', tone: 'neutral' },
}

export const MODERATION_STATUS_META: Record<string, { label: MessageKey; tone: Tone }> = {
  PENDING: { label: 'workbench.moderationStatus.PENDING', tone: 'neutral' },
  RUNNING: { label: 'workbench.moderationStatus.RUNNING', tone: 'accent' },
  PASSED: { label: 'workbench.moderationStatus.PASSED', tone: 'success' },
  REJECTED: { label: 'workbench.moderationStatus.REJECTED', tone: 'danger' },
  NEEDS_HUMAN: { label: 'workbench.moderationStatus.NEEDS_HUMAN', tone: 'warning' },
  FAILED: { label: 'workbench.moderationStatus.FAILED', tone: 'danger' },
}

export const MANGA_PLACE_OPTIONS: { value: string; label: MessageKey }[] = [
  { value: 'VOLUME', label: 'workbench.mangaPlace.VOLUME' },
  { value: 'SERIALIZATION', label: 'workbench.mangaPlace.SERIALIZATION' },
  { value: 'EXTRA', label: 'workbench.mangaPlace.EXTRA' },
]

export const MANGA_CHAPTER_TYPE_OPTIONS: { value: string; label: MessageKey }[] = [
  { value: 'SERIALIZATION', label: 'workbench.mangaChapterType.SERIALIZATION' },
  { value: 'EXTRA', label: 'workbench.mangaPlace.EXTRA' },
]

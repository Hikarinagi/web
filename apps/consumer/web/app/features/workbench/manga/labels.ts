import type { MessageKey } from '~~/i18n/keys'
import { langLabel } from '~/features/galgame/labels'

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

export const MANGA_MODE_LABEL: Record<string, MessageKey> = {
  UPLOAD: 'workbench.manga.mode.UPLOAD',
  TRANSLATION: 'workbench.manga.mode.TRANSLATION',
}

export function projectKind(project: {
  mode: string
  source_lang: string | null
  target_lang: string | null
}): string {
  return project.mode === 'TRANSLATION'
    ? translate('workbench.manga.kind.translation', {
        source: langLabel(project.source_lang),
        target: langLabel(project.target_lang),
      })
    : translate('workbench.manga.kind.upload', { source: langLabel(project.source_lang) })
}

export const MANGA_ROLE_LABEL: Record<string, MessageKey> = {
  OWNER: 'workbench.manga.role.OWNER',
  MANAGER: 'workbench.manga.role.MANAGER',
  TRANSLATOR: 'workbench.manga.role.TRANSLATOR',
  PROOFREADER: 'workbench.manga.role.PROOFREADER',
  TYPESETTER: 'workbench.manga.role.TYPESETTER',
  REDRAWER: 'workbench.manga.role.REDRAWER',
  REVIEWER: 'workbench.manga.role.REVIEWER',
}

export const MANGA_MEMBER_ROLE_OPTIONS: { value: string; label: MessageKey }[] = [
  { value: 'MANAGER', label: 'workbench.manga.role.MANAGER' },
  { value: 'TRANSLATOR', label: 'workbench.manga.role.TRANSLATOR' },
  { value: 'PROOFREADER', label: 'workbench.manga.role.PROOFREADER' },
  { value: 'TYPESETTER', label: 'workbench.manga.role.TYPESETTER' },
  { value: 'REDRAWER', label: 'workbench.manga.role.REDRAWER' },
  { value: 'REVIEWER', label: 'workbench.manga.role.REVIEWER' },
]

export const MANGA_TASK_LABEL: Record<string, MessageKey> = {
  DETECT: 'workbench.manga.task.DETECT',
  OCR: 'workbench.manga.task.OCR',
  TRANSLATE: 'workbench.manga.task.TRANSLATE',
  INPAINT: 'workbench.manga.task.INPAINT',
}

export const MANGA_TASK_STATUS_META: Record<string, { label: MessageKey; tone: Tone }> = {
  PENDING: { label: 'workbench.manga.taskStatus.PENDING', tone: 'neutral' },
  RUNNING: { label: 'workbench.manga.taskStatus.RUNNING', tone: 'accent' },
  DONE: { label: 'workbench.manga.taskStatus.DONE', tone: 'success' },
  FAILED: { label: 'workbench.manga.taskStatus.FAILED', tone: 'danger' },
  CANCELLED: { label: 'workbench.manga.taskStatus.CANCELLED', tone: 'neutral' },
}

export const MANGA_PAGE_STATE_META: Record<number, { label: MessageKey; tone: Tone }> = {
  0: { label: 'workbench.manga.pageState.unlabeled', tone: 'neutral' },
  10: { label: 'workbench.manga.pageState.labeled', tone: 'warning' },
  20: { label: 'workbench.manga.pageState.translated', tone: 'accent' },
  30: { label: 'workbench.manga.pageState.typeset', tone: 'success' },
}

export const MANGA_POSITION_OPTIONS: { value: string; label: MessageKey }[] = [
  { value: 'INSIDE', label: 'workbench.manga.position.INSIDE' },
  { value: 'OUTSIDE', label: 'workbench.manga.position.OUTSIDE' },
]

export const MANGA_PROJECT_STATUS_LABEL: Record<string, MessageKey> = {
  DRAFT: 'workbench.manga.projectStatus.DRAFT',
  ACTIVE: 'workbench.manga.projectStatus.ACTIVE',
  REVIEW: 'workbench.manga.projectStatus.REVIEW',
  PUBLISHED: 'workbench.manga.projectStatus.PUBLISHED',
  STALE: 'workbench.manga.projectStatus.STALE',
  ARCHIVED: 'workbench.manga.projectStatus.ARCHIVED',
}

export function projectStatusLabel(
  project: { status: string; mode: string },
  returned: boolean,
): string {
  if (returned && project.status !== 'REVIEW')
    return translate('workbench.manga.projectStatus.returned')
  if (project.status === 'ACTIVE' && project.mode === 'UPLOAD') return translate('common.uploading')
  const label = MANGA_PROJECT_STATUS_LABEL[project.status]
  return label ? translate(label) : project.status
}

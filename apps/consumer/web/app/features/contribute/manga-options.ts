import { mangaChapterNumber } from '@hikarinagi/shared'
import { belongsTo } from '~/features/manga/volumes'
import { getMangaVolumeLabel, getMangaVolumeTitle } from '~/utils/media/manga'
import type { MangaTargetChapter, MangaTargetClaim, MangaTargetVolume } from './manga-target'

export interface TargetOption {
  value: number
  label: string
  description?: string
  disabled?: boolean
  pages?: number
}

const ownerName = (project: MangaTargetClaim) => project.owner.nickname || project.owner.name

export function volumeOptions(
  volumes: MangaTargetVolume[],
  chapters: MangaTargetChapter[],
  claims: MangaTargetClaim[],
  context: { published?: MangaTargetClaim[]; upload?: boolean; viewerId?: number | null } = {},
): TargetOption[] {
  const filled = chapters.filter(
    chapter => chapter.chapter_type === 'VOLUME' && chapter.page_count > 0,
  )
  const claimed = claims.filter(claim => claim.scope === 'VOLUME')
  const uploaded = (context.published ?? []).filter(project => project.scope === 'VOLUME')
  return volumes.map(volume => {
    const label = getMangaVolumeLabel(volume) ?? getMangaVolumeTitle(volume)
    const range = volume.chapters
      ? volume.chapters.first === volume.chapters.last
        ? translate('common.chapterNumber', {
            number: mangaChapterNumber(volume.chapters.first),
          })
        : translate('common.chapterRange', {
            first: mangaChapterNumber(volume.chapters.first),
            last: mangaChapterNumber(volume.chapters.last),
          })
      : null
    const note = (state?: string) =>
      [range, state].filter(Boolean).join(translate('contribute.mangaOptions.separator')) ||
      undefined
    const claim = claimed.find(item => belongsTo(item, volume))
    if (claim) {
      return {
        value: volume.id,
        label,
        description: note(translate('contribute.mangaOptions.claimed', { name: ownerName(claim) })),
        disabled: true,
      }
    }
    const content = filled.find(chapter => belongsTo(chapter, volume))
    if (content && !context.upload) {
      return {
        value: volume.id,
        label,
        description: note(translate('contribute.listed')),
        disabled: true,
      }
    }
    const upload = uploaded.find(project => belongsTo(project, volume))
    if (upload && upload.owner.id === context.viewerId) {
      return {
        value: volume.id,
        label,
        description: note(translate('contribute.mangaOptions.mine')),
        disabled: true,
      }
    }
    if (upload) {
      return {
        value: volume.id,
        label,
        description: note(
          translate('contribute.mangaOptions.uploadedBy', { name: ownerName(upload) }),
        ),
        disabled: true,
      }
    }
    if (!content) return { value: volume.id, label, description: note() }
    return {
      value: volume.id,
      label,
      description: note(translate('contribute.mangaOptions.pages', { count: content.page_count })),
      pages: content.page_count,
    }
  })
}

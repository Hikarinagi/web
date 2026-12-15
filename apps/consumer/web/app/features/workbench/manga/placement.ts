import { mangaChapterNumber } from '@hikarinagi/shared'
import type { BackendMangaProject } from './manga'

export type MangaPlacement = NonNullable<BackendMangaProject['placement']>

export function placementHeading(placement: MangaPlacement): string {
  const number = (value: number | null) => mangaChapterNumber(String(value ?? ''))
  if (placement.kind === 'volume' && placement.title) return placement.title
  if (placement.kind === 'volume') {
    const edition = placement.set_name ?? placement.edition
    return `${edition ?? ''}${
      placement.volume === null
        ? translate('common.facts.volumes')
        : translate('workbench.manga.placement.volume', { volume: placement.volume })
    }`
  }
  if (placement.kind === 'chapters') {
    return placement.first === placement.last
      ? translate('common.chapterNumber', { number: number(placement.first) })
      : translate('common.chapterRange', {
          first: number(placement.first),
          last: number(placement.last),
        })
  }
  if (placement.kind === 'extra')
    return placement.title
      ? translate('workbench.manga.placement.extraTitled', { title: placement.title })
      : translate('workbench.manga.placement.extra')
  return translate('workbench.manga.placement.unknown')
}

export function placementBasis(placement: MangaPlacement): string {
  return placement.evidence.map(item => item.note).join(translate('common.clauseSeparator'))
}

export function placementLine(placement: MangaPlacement): string {
  const basis = placementBasis(placement)
  return basis
    ? translate('workbench.manga.placement.line', {
        heading: placementHeading(placement),
        basis,
      })
    : placementHeading(placement)
}

export function placementMethod(placement: MangaPlacement): string {
  const source = translate(`workbench.manga.placement.source.${placement.source}`)
  return placement.source === 'mechanical' || placement.kind === 'unknown'
    ? source
    : translate('workbench.manga.placement.method', {
        source,
        confidence: translate(`workbench.manga.placement.confidence.${placement.confidence}`),
      })
}

export function placementOutcome(placement: MangaPlacement): string {
  if (placement.applied) return translate('workbench.manga.placement.applied')
  const reasons = [
    placement.problem ? translate(`workbench.manga.placement.problem.${placement.problem}`) : null,
    placement.flaws.length
      ? translate('workbench.manga.placement.flaws', { count: placement.flaws.length })
      : null,
  ].filter(Boolean)
  return reasons.length
    ? translate('workbench.manga.placement.pendingFor', {
        reasons: reasons.join(translate('common.commaSeparator')),
      })
    : translate('workbench.manga.placement.pending')
}

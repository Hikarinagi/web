import { yearOf, type LightNovelSummary, type SeriesCardItem } from '~/features/light-novel/explore'

export function titleOf(item: SeriesCardItem): string {
  return item.name_cn || item.name || translate('common.untitledLightNovel', { id: item.id })
}

export function subText(item: LightNovelSummary): string {
  const year = yearOf(item)
  return (
    item.author?.name ||
    item.bunko?.name ||
    (year ? String(year) : translate('code.workType.LIGHT_NOVEL'))
  )
}

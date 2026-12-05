export type EntityCardLinkType =
  | 'galgame'
  | 'light_novel'
  | 'light_novel_volume'
  | 'manga'
  | 'person'
  | 'producer'
  | 'character'
  | 'article'
  | 'post'

export function entityHref(type: EntityCardLinkType, id: number): string {
  switch (type) {
    case 'galgame':
      return `/galgames/${id}`
    case 'light_novel':
      return `/light-novels/${id}`
    case 'light_novel_volume':
      return `/light-novel-volumes/${id}`
    case 'manga':
      return `/mangas/${id}`
    case 'person':
      return `/people/${id}`
    case 'producer':
      return `/producers/${id}`
    case 'character':
      return `/characters/${id}`
    case 'article':
      return `/articles/${id}`
    case 'post':
      return `/posts/${id}`
  }
}

export function rateWorkHref(
  rateType: 'galgame_rate' | 'light_novel_rate' | 'manga_rate',
  workId: number,
): string {
  switch (rateType) {
    case 'galgame_rate':
      return `/galgames/${workId}`
    case 'light_novel_rate':
      return `/light-novels/${workId}`
    case 'manga_rate':
      return `/mangas/${workId}`
  }
}

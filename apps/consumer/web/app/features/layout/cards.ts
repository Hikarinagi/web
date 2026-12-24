import type { NavPageData } from '~~/server/api/pages/nav.get'
import { dayLabel, relativeDay } from '~/features/landing/labels'
import type { HikariImageSource } from '~/utils/media/image'

export type NavArt =
  | { kind: 'cover'; image: HikariImageSource }
  | { kind: 'strip'; covers: HikariImageSource[] }
  | { kind: 'wall'; covers: HikariImageSource[] }
  | { kind: 'podium'; items: { title: string; cover?: HikariImageSource }[] }
  | { kind: 'calendar'; date: string; covers: HikariImageSource[] }

interface NavCard {
  art?: NavArt
  note?: string
}

export function navCard(to: string, data: NavPageData | null | undefined): NavCard {
  const { galgames, novels, mangas } = data ?? {}
  const wall = (part?: { covers: HikariImageSource[]; total: number }): NavCard =>
    part
      ? {
          art: { kind: 'wall', covers: part.covers },
          note: translate('layout.nav.card.works', {
            count: part.total.toLocaleString(currentLocale()),
          }),
        }
      : {}
  const podium = (items?: { title: string; cover?: HikariImageSource }[]): NavCard =>
    items?.length
      ? {
          art: { kind: 'podium', items },
          note: translate('layout.nav.card.first', { title: items[0]!.title }),
        }
      : {}
  const strip = (covers?: HikariImageSource[], note?: string): NavCard =>
    covers?.length ? { art: { kind: 'strip', covers }, note } : {}

  switch (to) {
    case '/galgames':
      return galgames?.home.image
        ? {
            art: { kind: 'cover', image: galgames.home.image },
            note: galgames.home.title
              ? translate('layout.nav.card.hot', { title: galgames.home.title })
              : undefined,
          }
        : {}
    case '/light-novels':
      return strip(
        novels?.home.covers,
        novels?.home.title
          ? translate('layout.nav.card.volume', { title: novels.home.title })
          : undefined,
      )
    case '/mangas':
      return strip(
        mangas?.home.covers,
        mangas?.home.updated
          ? translate('layout.nav.card.updated', {
              day: relativeDay(mangas.home.updated.date, mangas.today),
              count: mangas.home.updated.count,
            })
          : undefined,
      )
    case '/galgames/browse':
      return wall(galgames?.browse)
    case '/light-novels/browse':
      return wall(novels?.browse)
    case '/mangas/browse':
      return wall(mangas?.browse)
    case '/light-novels/ranking':
      return podium(novels?.ranking)
    case '/mangas/ranking':
      return podium(mangas?.ranking)
    case '/galgames/calendar':
      return galgames?.calendar
        ? {
            art: { kind: 'calendar', ...galgames.calendar },
            note: translate('layout.nav.card.release', {
              day: dayLabel(galgames.calendar.date),
              count: galgames.calendar.count,
            }),
          }
        : {}
    default:
      return {}
  }
}

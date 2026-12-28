import type { ShelfWork } from './work'

type Translate = ReturnType<typeof useLocaleText>['t']

const pad = (value: number) => String(value).padStart(2, '0')
const dayOf = (value: Date) =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()

export function groupByTime(works: ShelfWork[], now: Date, t: Translate) {
  const groups: { label: string; entries: { work: ShelfWork; time: string }[] }[] = []
  for (const work of works) {
    const at = new Date(work.at)
    const days = Math.round((dayOf(now) - dayOf(at)) / 86_400_000)
    const month = at.getMonth() + 1
    const clock = `${pad(at.getHours())}:${pad(at.getMinutes())}`
    const date = t('time.monthDay', { month, day: at.getDate() })
    const label =
      days <= 0
        ? t('space.bookshelf.span.today')
        : days === 1
          ? t('space.bookshelf.span.yesterday')
          : days < 7
            ? t('space.bookshelf.span.week')
            : t('time.yearMonth', { year: at.getFullYear(), month })
    const entry = { work, time: days <= 1 ? clock : date }
    const last = groups.at(-1)
    if (last?.label === label) last.entries.push(entry)
    else groups.push({ label, entries: [entry] })
  }
  return groups
}

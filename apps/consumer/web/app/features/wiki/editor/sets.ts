import type { composer } from './compose'

type Parts = Pick<ReturnType<typeof composer>, 'entriesOf' | 'first'>

interface Release {
  date: string
  length: number
}

const LENGTH: Record<string, number> = { YEAR: 4, MONTH: 7 }
const NOT_ORIGINAL = new Set(['OMNIBUS', 'BOXED_SET', 'TRANSLATION'])
const DERIVED = new Set(['DIGITAL', 'SPECIAL'])

const compare = (a: Release, b: Release) => {
  const length = Math.min(a.length, b.length)
  return a.date.slice(0, length).localeCompare(b.date.slice(0, length))
}

export function originalSet(parts: Parts, series: number): number | null {
  const linked = (
    type: 'VOLUME_SET' | 'VOLUME' | 'BOOK',
    property: 'SERIES' | 'VOLUME_SET' | 'INCLUDED_VOLUME',
    target: number,
  ) =>
    parts
      .entriesOf(type)
      .filter(item => parts.first(item.id, property)?.target?.id === target)
      .map(item => item.id)
  const format = (book: number) => parts.first(book, 'BOOK_FORMAT')?.code ?? ''
  const released = (book: number): Release[] => {
    const value = parts.first(book, 'RELEASE_DATE')
    return value?.date
      ? [{ date: value.date, length: LENGTH[value.date_precision ?? ''] ?? 10 }]
      : []
  }
  const start = (set: number) =>
    linked('VOLUME', 'VOLUME_SET', set)
      .flatMap(volume => {
        const kept = linked('BOOK', 'INCLUDED_VOLUME', volume).filter(
          book => !NOT_ORIGINAL.has(format(book)),
        )
        const regular = kept.filter(book => !DERIVED.has(format(book)))
        return (regular.length ? regular : kept).flatMap(released).sort(compare).slice(0, 1)
      })
      .sort(compare)[0] ?? null
  const [first] = linked('VOLUME_SET', 'SERIES', series)
    .map(id => ({ id, start: start(id) }))
    .sort((a, b) =>
      a.start && b.start
        ? compare(a.start, b.start) || a.id - b.id
        : a.start
          ? -1
          : b.start
            ? 1
            : a.id - b.id,
    )
  return first?.id ?? null
}

export function rangeText(from: string, to: string) {
  const full = (date: string) => {
    const [year, month, day] = date.split('-').map(Number)
    return translate('ranking.range.full', { year, month, day })
  }
  if (from === to) return full(to)
  const [, month, day] = to.split('-').map(Number)
  const end =
    from.slice(0, 4) === to.slice(0, 4)
      ? translate('ranking.range.monthDay', { month, day })
      : full(to)
  return translate('ranking.range.span', { from: full(from), to: end })
}

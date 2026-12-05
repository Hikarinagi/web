export function rangeText(from: string, to: string) {
  const full = (date: string) => {
    const [year, month, day] = date.split('-').map(Number)
    return translate('time.date', { year, month, day })
  }
  if (from === to) return full(to)
  const [, month, day] = to.split('-').map(Number)
  const end =
    from.slice(0, 4) === to.slice(0, 4) ? translate('time.monthDay', { month, day }) : full(to)
  return translate('common.dateRange', { from: full(from), to: end })
}

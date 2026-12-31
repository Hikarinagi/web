const FORTUNE_DAYS = 3

export function isFortuneDay(date: Date): boolean {
  return date.getMonth() === 0 && date.getDate() <= FORTUNE_DAYS
}

export function isLastFortuneDay(date: Date): boolean {
  return date.getMonth() === 0 && date.getDate() === FORTUNE_DAYS
}

export function celebratedYear(date: Date): number | null {
  if (date.getMonth() === 11 && date.getDate() === 31) return date.getFullYear() + 1
  return isFortuneDay(date) ? date.getFullYear() : null
}

export function msToNewYear(date: Date): number {
  return new Date(date.getFullYear() + 1, 0, 1).getTime() - date.getTime()
}

export function isWish(query: string, date: Date, phrases: readonly string[]): boolean {
  const year = celebratedYear(date)
  if (year === null) return false
  const text = query
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '')
  return text === String(year) || phrases.includes(text.replace(String(year), ''))
}

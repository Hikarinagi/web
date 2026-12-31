import type { MascotFortuneWork } from '~~/server/api/mascot/fortune.get'
import { formatLocalDateKey } from '~/features/mascot/events'

const STORAGE_KEY = 'hikari-new-year-fortune'

const LOTS = [
  { level: 'great', weight: 20, verses: ['great1', 'great2', 'great3'] },
  { level: 'middle', weight: 25, verses: ['middle1', 'middle2'] },
  { level: 'good', weight: 25, verses: ['good1', 'good2'] },
  { level: 'small', weight: 20, verses: ['small1', 'small2'] },
  { level: 'last', weight: 10, verses: ['last1', 'last2'] },
] as const

type Lot = (typeof LOTS)[number]

export interface Fortune {
  date: string
  level: Lot['level']
  verse: Lot['verses'][number]
  work: MascotFortuneWork
}

export function drawFortune(work: MascotFortuneWork, date: Date, random = Math.random): Fortune {
  let rest = random() * LOTS.reduce((sum, lot) => sum + lot.weight, 0)
  const lot = LOTS.find(item => (rest -= item.weight) < 0) ?? LOTS[0]
  const verse = lot.verses[Math.floor(random() * lot.verses.length)] ?? lot.verses[0]
  return { date: formatLocalDateKey(date), level: lot.level, verse, work }
}

export function readFortune(date: Date): Fortune | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Fortune | null
    return saved?.date === formatLocalDateKey(date) ? saved : null
  } catch {
    return null
  }
}

export function saveFortune(fortune: Fortune) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fortune))
  } catch {
    return
  }
}

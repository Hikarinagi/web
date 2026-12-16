import type { MascotWeatherCondition } from '~~/server/utils/mascot-weather'

export type MascotTimeSlot =
  'dawn' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'lateNight' | 'midnight'

export type MascotHolidayId =
  | 'newYear'
  | 'springFestival'
  | 'lantern'
  | 'valentine'
  | 'aprilFools'
  | 'labor'
  | 'children'
  | 'dragonBoat'
  | 'qixi'
  | 'midAutumn'
  | 'national'
  | 'halloween'
  | 'singles'
  | 'christmas'
  | 'newYearEve'

export interface MascotWeatherSnapshot {
  raining: boolean
  condition: MascotWeatherCondition
  weather_code: number | null
  temperature: number | null
}

export type MascotWeatherTrigger = 'rain' | 'storm' | 'snow' | 'sunny' | 'hot' | 'cold'

export type MascotHoverHintId =
  'search' | 'login' | 'galgames' | 'lightNovels' | 'mangas' | 'footer'

const LUNAR_FESTIVAL_DATES: Readonly<Record<string, MascotHolidayId>> = {
  '2025-01-28': 'springFestival',
  '2025-01-29': 'springFestival',
  '2025-01-30': 'springFestival',
  '2025-01-31': 'springFestival',
  '2025-02-12': 'lantern',
  '2025-05-31': 'dragonBoat',
  '2025-08-29': 'qixi',
  '2025-10-06': 'midAutumn',

  '2026-02-16': 'springFestival',
  '2026-02-17': 'springFestival',
  '2026-02-18': 'springFestival',
  '2026-02-19': 'springFestival',
  '2026-03-03': 'lantern',
  '2026-06-19': 'dragonBoat',
  '2026-08-19': 'qixi',
  '2026-09-25': 'midAutumn',

  '2027-02-05': 'springFestival',
  '2027-02-06': 'springFestival',
  '2027-02-07': 'springFestival',
  '2027-02-08': 'springFestival',
  '2027-02-20': 'lantern',
  '2027-06-09': 'dragonBoat',
  '2027-08-08': 'qixi',
  '2027-09-15': 'midAutumn',

  '2028-01-25': 'springFestival',
  '2028-01-26': 'springFestival',
  '2028-01-27': 'springFestival',
  '2028-01-28': 'springFestival',
  '2028-02-09': 'lantern',
  '2028-05-28': 'dragonBoat',
  '2028-08-26': 'qixi',
  '2028-10-03': 'midAutumn',

  '2029-02-12': 'springFestival',
  '2029-02-13': 'springFestival',
  '2029-02-14': 'springFestival',
  '2029-02-15': 'springFestival',
  '2029-02-26': 'lantern',
  '2029-06-16': 'dragonBoat',
  '2029-08-16': 'qixi',
  '2029-09-22': 'midAutumn',

  '2030-02-02': 'springFestival',
  '2030-02-03': 'springFestival',
  '2030-02-04': 'springFestival',
  '2030-02-05': 'springFestival',
  '2030-02-17': 'lantern',
  '2030-06-05': 'dragonBoat',
  '2030-08-05': 'qixi',
  '2030-09-12': 'midAutumn',

  '2031-01-22': 'springFestival',
  '2031-01-23': 'springFestival',
  '2031-01-24': 'springFestival',
  '2031-01-25': 'springFestival',
  '2031-02-06': 'lantern',
  '2031-06-24': 'dragonBoat',
  '2031-08-24': 'qixi',
  '2031-10-01': 'midAutumn',

  '2032-02-10': 'springFestival',
  '2032-02-11': 'springFestival',
  '2032-02-12': 'springFestival',
  '2032-02-13': 'springFestival',
  '2032-02-25': 'lantern',
  '2032-06-12': 'dragonBoat',
  '2032-08-12': 'qixi',
  '2032-09-19': 'midAutumn',

  '2033-01-30': 'springFestival',
  '2033-01-31': 'springFestival',
  '2033-02-01': 'springFestival',
  '2033-02-02': 'springFestival',
  '2033-02-14': 'lantern',
  '2033-06-01': 'dragonBoat',
  '2033-08-01': 'qixi',
  '2033-09-08': 'midAutumn',

  '2034-02-18': 'springFestival',
  '2034-02-19': 'springFestival',
  '2034-02-20': 'springFestival',
  '2034-02-21': 'springFestival',
  '2034-03-05': 'lantern',
  '2034-06-20': 'dragonBoat',
  '2034-08-20': 'qixi',
  '2034-09-27': 'midAutumn',

  '2035-02-07': 'springFestival',
  '2035-02-08': 'springFestival',
  '2035-02-09': 'springFestival',
  '2035-02-10': 'springFestival',
  '2035-02-22': 'lantern',
  '2035-06-10': 'dragonBoat',
  '2035-08-10': 'qixi',
  '2035-09-16': 'midAutumn',
}

const SOLAR_FESTIVAL_DATES: Readonly<Record<string, MascotHolidayId>> = {
  '01-01': 'newYear',
  '02-14': 'valentine',
  '04-01': 'aprilFools',
  '05-01': 'labor',
  '06-01': 'children',
  '10-01': 'national',
  '10-02': 'national',
  '10-03': 'national',
  '10-31': 'halloween',
  '11-11': 'singles',
  '12-24': 'christmas',
  '12-25': 'christmas',
  '12-31': 'newYearEve',
}

export function resolveTimeSlot(hour: number): MascotTimeSlot {
  if (hour >= 5 && hour < 8) return 'dawn'
  if (hour >= 8 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 14) return 'noon'
  if (hour >= 14 && hour < 18) return 'afternoon'
  if (hour >= 18 && hour < 22) return 'evening'
  if (hour >= 22) return 'lateNight'
  return 'midnight'
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function resolveHolidayId(date: Date): MascotHolidayId | null {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const fullKey = `${y}-${m}-${d}`
  const mdKey = `${m}-${d}`
  return LUNAR_FESTIVAL_DATES[fullKey] ?? SOLAR_FESTIVAL_DATES[mdKey] ?? null
}

export function resolveWeatherTrigger(
  snapshot: MascotWeatherSnapshot,
): MascotWeatherTrigger | null {
  if (snapshot.condition === 'storm') return 'storm'
  if (snapshot.raining || snapshot.condition === 'rain') return 'rain'
  if (snapshot.condition === 'snow') return 'snow'
  if (typeof snapshot.temperature === 'number' && Number.isFinite(snapshot.temperature)) {
    if (snapshot.temperature >= 32) return 'hot'
    if (snapshot.temperature <= 4) return 'cold'
  }
  if (snapshot.condition === 'clear') return 'sunny'
  return null
}

export function matchHoverHintTarget(target: Element | null): MascotHoverHintId | null {
  if (!target || typeof target.closest !== 'function') return null

  if (target.closest('footer')) return 'footer'

  const link = target.closest('a[href], button, input[type="search"], [role="searchbox"]')
  if (!link) return null

  const href = link.getAttribute('href') ?? ''
  if (href === '/search' || href.startsWith('/search?')) return 'search'
  if (
    link.tagName === 'INPUT' &&
    (link.getAttribute('type') === 'search' || Boolean(link.closest('header, nav')))
  ) {
    return 'search'
  }
  if (href === '/login' || href.startsWith('/login?') || href === '/auth/login') return 'login'
  if (href === '/galgames' || href === '/galgames/browse') return 'galgames'
  if (href === '/light-novels' || href === '/light-novels/browse') return 'lightNovels'
  if (href === '/mangas' || href === '/mangas/browse') return 'mangas'

  return null
}

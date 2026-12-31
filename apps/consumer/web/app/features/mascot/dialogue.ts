import type { MessageKey } from '~~/i18n/keys'
import type {
  MascotRandomEntry,
  MascotRandomEntryKind,
} from '~~/server/api/mascot/random-entry.get'
import type {
  MascotCharacterId,
  MascotClipId,
  MascotEventMap,
  MascotHitZone,
  MascotParticleKind,
  MascotSpeechAction,
} from './bus'
import {
  getProfile,
  resolveZoneRule,
  type MascotEventPoolKey,
  type MascotPropConfig,
  type MascotVariantPreset,
} from './config'
import {
  resolveHolidayId,
  resolveTimeSlot,
  type MascotHoverHintId,
  type MascotWeatherTrigger,
} from './events'

export type MascotPropMeta = MascotPropConfig

export interface MascotReaction {
  key: MessageKey
  params?: Record<string, string | number>
  expression: string
  clip?: MascotClipId
  fx?: MascotParticleKind
  tempProp?: { id: string; durationMs: number }
  switchTo?: MascotCharacterId
  action?: MascotSpeechAction
}

export interface GreetingReactionOptions {
  allowHoliday?: boolean
  randomFn?: () => number
}

export interface ZoneReactionOptions {
  streak?: number
  random?: number
}

const lastPickedIndex = new Map<string, number>()

export function resetDialogueHistory(): void {
  lastPickedIndex.clear()
}

export function getProps(character: MascotCharacterId): readonly MascotPropMeta[] {
  return getProfile(character)?.props ?? []
}

export function pickVariant<T>(
  bucket: string,
  items: readonly T[],
  rng: () => number = Math.random,
): T {
  if (items.length <= 1) return items[0]!
  const prev = lastPickedIndex.get(bucket)
  let idx = Math.floor(rng() * items.length) % items.length
  if (prev !== undefined && idx === prev) {
    const step = 1 + (Math.floor(rng() * (items.length - 1)) % (items.length - 1))
    idx = (prev + step) % items.length
  }
  lastPickedIndex.set(bucket, idx)
  return items[idx]!
}

function toReaction(
  preset: MascotVariantPreset,
  extra?: { params?: Record<string, string | number>; action?: MascotSpeechAction },
): MascotReaction {
  return {
    key: preset.key,
    expression: preset.expression,
    ...(extra?.params ? { params: extra.params } : {}),
    ...(preset.clip ? { clip: preset.clip } : {}),
    ...(preset.fx ? { fx: preset.fx } : {}),
    ...(preset.tempProp ? { tempProp: { ...preset.tempProp } } : {}),
    ...(preset.switchTo ? { switchTo: preset.switchTo } : {}),
    ...(extra?.action ? { action: extra.action } : {}),
  }
}

export function eventPoolReaction(
  character: MascotCharacterId,
  poolKey: MascotEventPoolKey,
  randomFn?: () => number,
  extra?: { params?: Record<string, string | number>; action?: MascotSpeechAction },
): MascotReaction | null {
  const pool = getProfile(character)?.events[poolKey]
  if (!pool || pool.length === 0) return null
  return toReaction(pickVariant(`${character}:${poolKey}`, pool, randomFn), extra)
}

export function greetingReaction(
  character: MascotCharacterId,
  hourOrDate: number | Date,
  canCheckin = false,
  opts: GreetingReactionOptions = {},
): MascotReaction | null {
  const profile = getProfile(character)
  if (!profile) return null

  const date = typeof hourOrDate === 'number' ? null : hourOrDate
  const hour = typeof hourOrDate === 'number' ? hourOrDate : hourOrDate.getHours()
  const slot = resolveTimeSlot(hour)
  const checkinAction: MascotSpeechAction | undefined =
    canCheckin && (slot === 'dawn' || slot === 'morning')
      ? { kind: 'checkin', labelKey: 'mascot.speech.actions.checkin' }
      : undefined

  if (date && opts.allowHoliday) {
    const holiday = resolveHolidayId(date)
    const entry = holiday ? profile.greetings.holidays[holiday] : undefined
    if (entry) {
      return toReaction(entry, checkinAction ? { action: checkinAction } : undefined)
    }
  }

  const slotPool = profile.greetings.timeSlots[slot]
  if (!slotPool || slotPool.length === 0) return null
  const preset = pickVariant(`${character}:greet:${slot}`, slotPool, opts.randomFn)
  return toReaction(preset, checkinAction ? { action: checkinAction } : undefined)
}

export function weatherReaction(
  character: MascotCharacterId,
  trigger: MascotWeatherTrigger,
  randomFn?: () => number,
): MascotReaction | null {
  const pool = getProfile(character)?.weather[trigger]
  if (!pool || pool.length === 0) return null
  return toReaction(pickVariant(`${character}:weather:${trigger}`, pool, randomFn))
}

export function copyReaction(
  character: MascotCharacterId,
  randomFn?: () => number,
): MascotReaction | null {
  return eventPoolReaction(character, 'copy', randomFn)
}

export function tabReturnReaction(
  character: MascotCharacterId,
  randomFn?: () => number,
): MascotReaction | null {
  return eventPoolReaction(character, 'tabReturn', randomFn)
}

export function longSessionReaction(
  character: MascotCharacterId,
  randomFn?: () => number,
): MascotReaction | null {
  return eventPoolReaction(character, 'longSession', randomFn)
}

export function hoverHintReaction(
  character: MascotCharacterId,
  hint: MascotHoverHintId,
): MascotReaction | null {
  const preset = getProfile(character)?.hoverHints[hint]
  return preset ? toReaction(preset) : null
}

export function routeReaction(character: MascotCharacterId, path: string): MascotReaction | null {
  const profile = getProfile(character)
  if (!profile) return null
  const clean = path.replace(/\/+$/, '') || '/'
  for (const rule of profile.routes) {
    if (rule.exact !== undefined && clean === rule.exact) {
      return toReaction(rule.reaction)
    }
    if (rule.prefixes?.some(prefix => clean.startsWith(prefix))) {
      return toReaction(rule.reaction)
    }
  }
  return null
}

export function eventReaction<K extends keyof MascotEventMap>(
  character: MascotCharacterId,
  event: K,
  payload: MascotEventMap[K],
): MascotReaction | null {
  if (event === 'checkin:success') {
    const data = payload as MascotEventMap['checkin:success']
    const hasPoints = typeof data.points === 'number' && data.points > 0
    return eventPoolReaction(
      character,
      hasPoints ? 'checkinPoints' : 'checkinSuccess',
      undefined,
      hasPoints ? { params: { points: data.points! } } : undefined,
    )
  }
  if (event === 'lottery:win') return eventPoolReaction(character, 'lotteryWin')
  if (event === 'lottery:miss') return eventPoolReaction(character, 'lotteryMiss')
  if (event === 'fortune:reveal') {
    const data = payload as MascotEventMap['fortune:reveal']
    return eventPoolReaction(character, data.again ? 'fortuneAgain' : 'fortuneDraw')
  }
  if (event === 'fortune:miss') return eventPoolReaction(character, 'randomEntryEmpty')
  if (event === 'newYear:wish') return eventPoolReaction(character, 'newYearWish')
  if (event === 'nsfw:toggle') {
    const data = payload as MascotEventMap['nsfw:toggle']
    return eventPoolReaction(character, data.revealed ? 'nsfwReveal' : 'nsfwConceal')
  }
  return null
}

export function zoneReaction(
  character: MascotCharacterId,
  zone: MascotHitZone,
  opts: ZoneReactionOptions = {},
): MascotReaction | null {
  const profile = getProfile(character)
  if (!profile) return null

  const matched = resolveZoneRule(profile, zone)
  if (!matched) return null

  const { key: zoneKey, rule } = matched
  const streak = opts.streak ?? 1
  const rng = opts.random !== undefined ? () => opts.random! : Math.random

  if (
    rule.streakAt !== undefined &&
    streak >= rule.streakAt &&
    rule.streak &&
    rule.streak.length > 0
  ) {
    return toReaction(pickVariant(`${character}:${zoneKey}:s`, rule.streak, rng))
  }
  if (
    rule.bonusChance !== undefined &&
    rule.bonus &&
    rule.bonus.length > 0 &&
    rng() < rule.bonusChance
  ) {
    return toReaction(pickVariant(`${character}:${zoneKey}:b`, rule.bonus, rng))
  }
  if (rule.normal.length === 0) return null
  return toReaction(pickVariant(`${character}:${zoneKey}:n`, rule.normal, rng))
}

export function entryKindLabelKey(kind: MascotRandomEntryKind): MessageKey {
  if (kind === 'galgame') return 'mascot.entryKind.galgame'
  if (kind === 'light_novel') return 'mascot.entryKind.lightNovel'
  return 'mascot.entryKind.manga'
}

export function randomEntryReaction(
  character: MascotCharacterId,
  entry: MascotRandomEntry | null,
  kindLabel = '',
  randomFn?: () => number,
): MascotReaction | null {
  if (!entry) {
    return eventPoolReaction(character, 'randomEntryEmpty', randomFn)
  }
  return eventPoolReaction(character, 'randomEntry', randomFn, {
    params: { kind: kindLabel, title: entry.title },
    action: {
      kind: 'navigate',
      labelKey: 'mascot.speech.actions.openEntry',
      to: entry.path,
    },
  })
}

export function switchReaction(
  target: MascotCharacterId,
  randomFn?: () => number,
): MascotReaction | null {
  return eventPoolReaction(target, 'switchIn', randomFn)
}

export function dozeReaction(
  character: MascotCharacterId,
  randomFn?: () => number,
): MascotReaction | null {
  return eventPoolReaction(character, 'doze', randomFn)
}

export function wakeUpReaction(
  character: MascotCharacterId,
  randomFn?: () => number,
): MascotReaction | null {
  return eventPoolReaction(character, 'wakeUp', randomFn)
}

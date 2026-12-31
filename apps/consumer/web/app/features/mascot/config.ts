import type { MessageKey } from '~~/i18n/keys'
import type { MascotParticleKind } from './bus'
import type {
  MascotHolidayId,
  MascotHoverHintId,
  MascotTimeSlot,
  MascotWeatherTrigger,
} from './events'

export const MANIFEST_URL = '/mascot/manifest.json'

export type MascotActionTone = 'accent' | 'neutral'

export interface MascotManifestMeta {
  readonly nameKey?: MessageKey
  readonly shortNameKey?: MessageKey
  readonly switchToLabelKey?: MessageKey
  readonly actionTone?: MascotActionTone
}

export interface MascotOutfitConfig {
  readonly id: string
  readonly modelUrl: string
  readonly labelKey: MessageKey
  readonly previewUrl?: string
}

export interface MascotManifestEntry {
  readonly id: string
  readonly order: number
  readonly accent: string
  readonly modelUrl: string
  readonly avatarUrl: string
  readonly profileUrl?: string
  readonly defaultExpression?: string
  readonly defaultOutfit?: string
  readonly outfits?: readonly MascotOutfitConfig[]
  readonly fortuneOutfit?: string
  readonly meta?: Readonly<Record<string, unknown>>
}

export interface MascotManifest {
  readonly schema: 4
  readonly defaultId: string
  readonly entries: readonly MascotManifestEntry[]
}

export interface MascotVariantPreset {
  readonly key: MessageKey
  readonly expression: string
  readonly clip?: string
  readonly fx?: MascotParticleKind
  readonly tempProp?: { readonly id: string; readonly durationMs: number }
  readonly switchTo?: string
}

export interface MascotPropConfig {
  readonly id: string
  readonly labelKey: MessageKey
  readonly defaultVisible: boolean
}

export interface MascotZoneRule {
  readonly aliases?: readonly string[]
  readonly draggable?: boolean
  readonly dragRig?: string
  readonly dragReleaseClip?: string
  readonly streakAt?: number
  readonly streak?: readonly MascotVariantPreset[]
  readonly bonusChance?: number
  readonly bonus?: readonly MascotVariantPreset[]
  readonly normal: readonly MascotVariantPreset[]
}

export interface MascotRouteRule {
  readonly exact?: string
  readonly prefixes?: readonly string[]
  readonly reaction: MascotVariantPreset
}

export interface MascotEventPools {
  readonly copy: readonly MascotVariantPreset[]
  readonly tabReturn: readonly MascotVariantPreset[]
  readonly longSession: readonly MascotVariantPreset[]
  readonly switchIn: readonly MascotVariantPreset[]
  readonly doze: readonly MascotVariantPreset[]
  readonly wakeUp: readonly MascotVariantPreset[]
  readonly checkinSuccess: readonly MascotVariantPreset[]
  readonly checkinPoints: readonly MascotVariantPreset[]
  readonly lotteryWin: readonly MascotVariantPreset[]
  readonly lotteryMiss: readonly MascotVariantPreset[]
  readonly nsfwReveal: readonly MascotVariantPreset[]
  readonly nsfwConceal: readonly MascotVariantPreset[]
  readonly randomEntry: readonly MascotVariantPreset[]
  readonly randomEntryEmpty: readonly MascotVariantPreset[]
  readonly countdownNotice: readonly MascotVariantPreset[]
  readonly countdownEnd: readonly MascotVariantPreset[]
  readonly newYearWish: readonly MascotVariantPreset[]
  readonly fortuneDraw?: readonly MascotVariantPreset[]
  readonly fortuneAgain?: readonly MascotVariantPreset[]
}

export type MascotEventPoolKey = keyof MascotEventPools

export interface MascotCharacterProfile {
  readonly schema: 1
  readonly id: string
  readonly props: readonly MascotPropConfig[]
  readonly greetings: {
    readonly holidays: Readonly<Partial<Record<MascotHolidayId, MascotVariantPreset>>>
    readonly timeSlots: Readonly<Record<MascotTimeSlot, readonly MascotVariantPreset[]>>
  }
  readonly weather: Readonly<Partial<Record<MascotWeatherTrigger, readonly MascotVariantPreset[]>>>
  readonly hoverHints: Readonly<Partial<Record<MascotHoverHintId, MascotVariantPreset>>>
  readonly routes: readonly MascotRouteRule[]
  readonly events: MascotEventPools
  readonly defaultZone: string
  readonly zones: Readonly<Record<string, MascotZoneRule>>
}

const manifestState = shallowRef<MascotManifest | null>(null)
const profileState = shallowRef<Readonly<Record<string, MascotCharacterProfile>>>({})
let manifestInflight: Promise<MascotManifest | null> | null = null
const profileInflight = new Map<string, Promise<MascotCharacterProfile | null>>()

function sortEntries(entries: readonly MascotManifestEntry[]): readonly MascotManifestEntry[] {
  return [...entries].sort((a, b) => a.order - b.order)
}

export function resolveRelativeUrl(baseFileUrl: string, targetPath: string): string {
  if (/^https?:\/\//i.test(targetPath) || targetPath.startsWith('/')) {
    return targetPath
  }
  try {
    return new URL(targetPath, new URL(baseFileUrl, 'http://local.invalid')).pathname
  } catch {
    return targetPath
  }
}

export function getManifest(): MascotManifest | null {
  return manifestState.value
}

export function getEntries(): readonly MascotManifestEntry[] {
  return manifestState.value ? sortEntries(manifestState.value.entries) : []
}

export function getEntry(characterId: string): MascotManifestEntry | null {
  if (!characterId || !manifestState.value) return null
  return manifestState.value.entries.find(item => item.id === characterId) ?? null
}

export function getFortuneHost(): MascotManifestEntry | null {
  return getEntries().find(item => item.fortuneOutfit) ?? null
}

export function getNextEntry(characterId: string): MascotManifestEntry | null {
  const ordered = getEntries()
  if (ordered.length === 0) return null
  const idx = ordered.findIndex(item => item.id === characterId)
  if (idx < 0) return ordered[0] ?? null
  return ordered[(idx + 1) % ordered.length] ?? null
}

export function getEntryMeta(entry: MascotManifestEntry | null): MascotManifestMeta {
  const raw = entry?.meta
  if (!raw || typeof raw !== 'object') return {}
  return {
    nameKey: typeof raw.nameKey === 'string' ? (raw.nameKey as MessageKey) : undefined,
    shortNameKey:
      typeof raw.shortNameKey === 'string' ? (raw.shortNameKey as MessageKey) : undefined,
    switchToLabelKey:
      typeof raw.switchToLabelKey === 'string' ? (raw.switchToLabelKey as MessageKey) : undefined,
    actionTone:
      raw.actionTone === 'accent' || raw.actionTone === 'neutral' ? raw.actionTone : undefined,
  }
}

export function getProfile(characterId: string): MascotCharacterProfile | null {
  if (!characterId) return null
  return profileState.value[characterId] ?? null
}

export function getDefaultProps(characterId: string): string[] {
  const profile = getProfile(characterId)
  if (!profile) return []
  return profile.props.filter(prop => prop.defaultVisible).map(prop => prop.id)
}

export function getOutfits(characterId: string): readonly MascotOutfitConfig[] {
  const entry = getEntry(characterId)
  return entry?.outfits ?? []
}

export function getDefaultOutfit(characterId: string): string {
  const entry = getEntry(characterId)
  if (!entry?.outfits || entry.outfits.length === 0) return ''
  if (entry.defaultOutfit && entry.outfits.some(outfit => outfit.id === entry.defaultOutfit)) {
    return entry.defaultOutfit
  }
  return entry.outfits[0]?.id ?? ''
}

export function resolveModelUrl(characterId: string, outfitId?: string): string | null {
  const entry = getEntry(characterId)
  if (!entry) return null
  if (outfitId && entry.outfits && entry.outfits.length > 0) {
    const match = entry.outfits.find(outfit => outfit.id === outfitId)
    if (match) return match.modelUrl
  }
  return entry.modelUrl
}

export function resolveZoneRule(
  profile: MascotCharacterProfile,
  zone: string,
): { key: string; rule: MascotZoneRule } | null {
  const direct = profile.zones[zone]
  if (direct) return { key: zone, rule: direct }

  for (const [key, rule] of Object.entries(profile.zones)) {
    if (rule.aliases?.includes(zone)) {
      return { key, rule }
    }
  }

  const fallback = profile.zones[profile.defaultZone]
  return fallback ? { key: profile.defaultZone, rule: fallback } : null
}

export function isValidManifest(input: unknown): input is MascotManifest {
  if (!input || typeof input !== 'object') return false
  const data = input as Partial<MascotManifest>
  if (data.schema !== 4 || typeof data.defaultId !== 'string' || !Array.isArray(data.entries)) {
    return false
  }
  if (data.entries.length === 0) return false
  const ids = new Set<string>()
  for (const item of data.entries) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      item.id.length === 0 ||
      typeof item.modelUrl !== 'string' ||
      typeof item.avatarUrl !== 'string'
    ) {
      return false
    }
    if (ids.has(item.id)) return false
    ids.add(item.id)
    if (item.outfits !== undefined) {
      if (!Array.isArray(item.outfits)) return false
      const outfitIds = new Set<string>()
      for (const outfit of item.outfits) {
        if (
          !outfit ||
          typeof outfit.id !== 'string' ||
          outfit.id.length === 0 ||
          typeof outfit.modelUrl !== 'string' ||
          outfit.modelUrl.length === 0 ||
          typeof outfit.labelKey !== 'string' ||
          outfit.labelKey.length === 0 ||
          (outfit.previewUrl !== undefined &&
            (typeof outfit.previewUrl !== 'string' || outfit.previewUrl.length === 0)) ||
          outfitIds.has(outfit.id)
        ) {
          return false
        }
        outfitIds.add(outfit.id)
      }
      if (item.defaultOutfit !== undefined && !outfitIds.has(item.defaultOutfit)) {
        return false
      }
    }
  }
  return ids.has(data.defaultId)
}

export async function loadManifest(): Promise<MascotManifest | null> {
  if (manifestState.value) return manifestState.value
  if (!manifestInflight) {
    manifestInflight = fetch(MANIFEST_URL)
      .then(async res => {
        if (!res.ok) return null
        const data = (await res.json()) as unknown
        if (!isValidManifest(data)) return null
        manifestState.value = data
        return data
      })
      .catch(() => null)
      .finally(() => {
        manifestInflight = null
      })
  }
  return manifestInflight
}

export async function loadProfile(characterId: string): Promise<MascotCharacterProfile | null> {
  if (!characterId) return null
  const existing = profileState.value[characterId]
  if (existing) return existing

  const pending = profileInflight.get(characterId)
  if (pending) return pending

  const promise = (async () => {
    const manifest = await loadManifest()
    const entry = manifest?.entries.find(item => item.id === characterId)
    const profileUrl = entry?.profileUrl
    if (!profileUrl) return null
    try {
      const res = await fetch(profileUrl)
      if (!res.ok) return null
      const profile = (await res.json()) as MascotCharacterProfile
      if (!profile || profile.schema !== 1 || profile.id !== characterId) return null
      profileState.value = {
        ...profileState.value,
        [characterId]: profile,
      }
      return profile
    } catch {
      return null
    }
  })().finally(() => {
    profileInflight.delete(characterId)
  })

  profileInflight.set(characterId, promise)
  return promise
}

export function seedConfig(
  manifest: MascotManifest,
  profiles: Readonly<Record<string, MascotCharacterProfile>> = {},
): void {
  manifestState.value = manifest
  profileState.value = { ...profiles }
}

export function resetConfig(): void {
  manifestState.value = null
  profileState.value = {}
  manifestInflight = null
  profileInflight.clear()
}

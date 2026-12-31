import { defineStore, skipHydrate } from 'pinia'
import type { MessageKey } from '~~/i18n/keys'
import type {
  MascotCharacterId,
  MascotClipId,
  MascotDockSide,
  MascotMode,
  MascotParticleKind,
  MascotSpeechAction,
} from '~/features/mascot/bus'
import {
  getDefaultOutfit,
  getDefaultProps,
  getEntries,
  getManifest,
  getNextEntry,
  getOutfits,
  type MascotManifest,
} from '~/features/mascot/config'

const STORAGE_KEY = 'hikari-mascot-v1'
export const DEFAULT_EXPRESSION_ID = 'default'
export const EXPRESSION_FALLBACK_HOLD_MS = 4500
const SCALE_MIN = 0.75
const SCALE_MAX = 1.35
const DEFAULT_SCALE = 1.2
const DEFAULT_DOCK_SIDE: MascotDockSide = 'left'
const BOOKMARK_Y_MIN = 0.12
const BOOKMARK_Y_MAX = 0.88
const DEFAULT_BOOKMARK_Y = 0.76
const MOBILE_BREAKPOINT = 768

export interface MascotSpeechState {
  id: number
  key: MessageKey
  params?: Record<string, string | number>
  character: MascotCharacterId
  action?: MascotSpeechAction
  createdAt: number
}

interface PersistedMascot {
  character: MascotCharacterId
  mode: MascotMode
  dockSide: MascotDockSide
  bookmarkY?: number
  scale: number
  gazeEnabled: boolean
  speechEnabled: boolean
  reducedFps: boolean
  activeProps: Record<MascotCharacterId, string[]>
  activeOutfits?: Record<MascotCharacterId, string>
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function defaultMode(): MascotMode {
  if (typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT) {
    return 'bookmark'
  }
  return 'expanded'
}

function parsePersisted(raw: string | null): Partial<PersistedMascot> | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return null
    return parsed as Partial<PersistedMascot>
  } catch {
    return null
  }
}

export const useMascotStore = defineStore('mascot', () => {
  const initialManifest = getManifest()
  const character = ref<MascotCharacterId>(initialManifest?.defaultId ?? '')
  const mode = ref<MascotMode>('expanded')
  const autoCollapsed = ref(false)
  const dockSide = ref<MascotDockSide>(DEFAULT_DOCK_SIDE)
  const bookmarkY = ref(DEFAULT_BOOKMARK_Y)
  const scale = ref(DEFAULT_SCALE)
  const gazeEnabled = ref(true)
  const speechEnabled = ref(true)
  const reducedFps = ref(false)
  const activeProps = ref<Record<MascotCharacterId, string[]>>({})
  const activeOutfits = ref<Record<MascotCharacterId, string>>({})
  const activeExpression = ref(DEFAULT_EXPRESSION_ID)
  const isDozing = ref(false)
  const lastWakeAt = ref(0)
  const hydrated = ref(false)

  const speech = shallowRef<MascotSpeechState | null>(null)
  const transientProp = shallowRef<{
    character: MascotCharacterId
    id: string
    until: number
  } | null>(null)
  const guestOutfit = shallowRef<{ character: MascotCharacterId; id: string } | null>(null)
  const pendingFx = shallowRef<{ seq: number; kind: MascotParticleKind; count?: number } | null>(
    null,
  )
  const pendingClip = shallowRef<{ seq: number; clip: MascotClipId } | null>(null)

  let speechSeq = 0
  let fxSeq = 0
  let clipSeq = 0
  let propTimer: ReturnType<typeof setTimeout> | null = null
  let exprTimer: ReturnType<typeof setTimeout> | null = null

  const displayMode = computed<MascotMode>(() => {
    if (mode.value === 'hidden') return 'hidden'
    if (autoCollapsed.value && mode.value === 'expanded') return 'bookmark'
    return mode.value
  })

  const effectiveProps = computed<string[]>(() => {
    const charId = character.value
    const base =
      charId && activeProps.value[charId] !== undefined
        ? activeProps.value[charId]!
        : charId
          ? getDefaultProps(charId)
          : []
    const flash = transientProp.value
    if (flash && flash.character === charId && !base.includes(flash.id)) {
      return [...base, flash.id]
    }
    return base
  })

  function getOutfit(charId: MascotCharacterId = character.value): string {
    if (!charId) return ''
    if (guestOutfit.value?.character === charId) return guestOutfit.value.id
    const saved = activeOutfits.value[charId]
    const list = getOutfits(charId)
    if (list.length === 0) return saved ?? ''
    if (saved && list.some(item => item.id === saved)) return saved
    return getDefaultOutfit(charId)
  }

  const currentOutfit = computed<string>(() => getOutfit(character.value))

  function save() {
    if (!import.meta.client) return
    const payload: PersistedMascot = {
      character: character.value,
      mode: mode.value,
      dockSide: dockSide.value,
      bookmarkY: bookmarkY.value,
      scale: scale.value,
      gazeEnabled: gazeEnabled.value,
      speechEnabled: speechEnabled.value,
      reducedFps: reducedFps.value,
      activeProps: activeProps.value,
      activeOutfits: activeOutfits.value,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      return
    }
  }

  function syncManifest(manifest: MascotManifest) {
    const validIds = new Set(manifest.entries.map(item => item.id))
    if (!character.value || !validIds.has(character.value)) {
      character.value = manifest.defaultId
    }
    const nextOutfits: Record<string, string> = { ...activeOutfits.value }
    let changed = false
    for (const entry of manifest.entries) {
      if (!entry.outfits || entry.outfits.length === 0) continue
      const saved = nextOutfits[entry.id]
      if (saved && !entry.outfits.some(item => item.id === saved)) {
        nextOutfits[entry.id] = entry.defaultOutfit ?? entry.outfits[0]?.id ?? ''
        changed = true
      }
    }
    if (changed) {
      activeOutfits.value = nextOutfits
    }
  }

  function syncDefaultProps(charId: MascotCharacterId, defaultIds: readonly string[]) {
    if (!charId || activeProps.value[charId] !== undefined) return
    activeProps.value = {
      ...activeProps.value,
      [charId]: [...defaultIds],
    }
  }

  function load() {
    if (!import.meta.client) return
    let raw: string | null = null
    try {
      raw = localStorage.getItem(STORAGE_KEY)
    } catch {
      raw = null
    }
    const data = parsePersisted(raw)
    const manifest = getManifest()
    if (!data) {
      if (manifest) syncManifest(manifest)
      mode.value = defaultMode()
      hydrated.value = true
      return
    }
    if (typeof data.character === 'string' && data.character.trim().length > 0) {
      const validIds = manifest ? new Set(manifest.entries.map(item => item.id)) : null
      if (!validIds || validIds.has(data.character)) {
        character.value = data.character
      } else if (manifest) {
        character.value = manifest.defaultId
      }
    } else if (manifest) {
      syncManifest(manifest)
    }
    if (data.mode === 'expanded' || data.mode === 'bookmark' || data.mode === 'hidden') {
      mode.value = data.mode
    } else {
      mode.value = defaultMode()
    }
    if (data.dockSide === 'left' || data.dockSide === 'right') {
      dockSide.value = data.dockSide
    }
    if (typeof data.bookmarkY === 'number' && Number.isFinite(data.bookmarkY)) {
      bookmarkY.value = clamp(
        Math.round(data.bookmarkY * 1000) / 1000,
        BOOKMARK_Y_MIN,
        BOOKMARK_Y_MAX,
      )
    }
    if (typeof data.scale === 'number' && Number.isFinite(data.scale)) {
      scale.value = clamp(Math.round(data.scale * 1000) / 1000, SCALE_MIN, SCALE_MAX)
    }
    if (typeof data.gazeEnabled === 'boolean') gazeEnabled.value = data.gazeEnabled
    if (typeof data.speechEnabled === 'boolean') speechEnabled.value = data.speechEnabled
    if (typeof data.reducedFps === 'boolean') reducedFps.value = data.reducedFps
    if (data.activeProps && typeof data.activeProps === 'object') {
      const sanitized: Record<string, string[]> = {}
      for (const [id, list] of Object.entries(data.activeProps)) {
        if (Array.isArray(list)) {
          sanitized[id] = list.filter((item): item is string => typeof item === 'string')
        }
      }
      activeProps.value = sanitized
    }
    if (data.activeOutfits && typeof data.activeOutfits === 'object') {
      const sanitizedOutfits: Record<string, string> = {}
      for (const [id, outfitId] of Object.entries(data.activeOutfits)) {
        if (typeof outfitId === 'string' && outfitId.trim().length > 0) {
          sanitizedOutfits[id] = outfitId
        }
      }
      activeOutfits.value = sanitizedOutfits
    }
    if (manifest) syncManifest(manifest)
    hydrated.value = true
  }

  function resetExpression() {
    if (exprTimer) {
      clearTimeout(exprTimer)
      exprTimer = null
    }
    activeExpression.value = DEFAULT_EXPRESSION_ID
  }

  function scheduleExpressionReset(delayMs = EXPRESSION_FALLBACK_HOLD_MS) {
    if (exprTimer) clearTimeout(exprTimer)
    exprTimer = setTimeout(
      () => {
        exprTimer = null
        activeExpression.value = DEFAULT_EXPRESSION_ID
      },
      Math.max(0, delayMs),
    )
  }

  function setCharacter(next: MascotCharacterId) {
    if (!next || character.value === next) return
    character.value = next
    resetExpression()
    speech.value = null
    transientProp.value = null
    isDozing.value = false
    save()
  }

  function toggleCharacter(): MascotCharacterId {
    const next = getNextEntry(character.value)
    if (!next) return character.value
    setCharacter(next.id)
    return next.id
  }

  function setMode(next: MascotMode) {
    mode.value = next
    autoCollapsed.value = false
    if (next !== 'expanded') {
      speech.value = null
      isDozing.value = false
      resetExpression()
    }
    save()
  }

  function applyLayoutMode(isFocusLayout: boolean) {
    if (mode.value === 'hidden') {
      autoCollapsed.value = false
      return
    }
    autoCollapsed.value = isFocusLayout
    if (isFocusLayout) {
      speech.value = null
      isDozing.value = false
      resetExpression()
    }
  }

  function restore() {
    mode.value = 'expanded'
    autoCollapsed.value = false
    save()
  }

  function setDockSide(side: MascotDockSide) {
    dockSide.value = side
    save()
  }

  function setBookmarkY(ratio: number) {
    if (!Number.isFinite(ratio)) return
    bookmarkY.value = clamp(Math.round(ratio * 1000) / 1000, BOOKMARK_Y_MIN, BOOKMARK_Y_MAX)
    save()
  }

  function setScale(value: number) {
    if (!Number.isFinite(value)) return
    scale.value = clamp(Math.round(value * 1000) / 1000, SCALE_MIN, SCALE_MAX)
    save()
  }

  function setGaze(enabled: boolean) {
    gazeEnabled.value = enabled
    save()
  }

  function setSpeech(enabled: boolean) {
    speechEnabled.value = enabled
    if (!enabled) {
      speech.value = null
      resetExpression()
    }
    save()
  }

  function setReducedFps(enabled: boolean) {
    reducedFps.value = enabled
    save()
  }

  function setExpression(id: string) {
    if (exprTimer) {
      clearTimeout(exprTimer)
      exprTimer = null
    }
    activeExpression.value = id
    isDozing.value = false
  }

  function recordWake(now = Date.now()) {
    lastWakeAt.value = now
  }

  function hasProp(propId: string): boolean {
    return effectiveProps.value.includes(propId)
  }

  function toggleProp(propId: string) {
    const charId = character.value
    if (!charId) return
    const current =
      activeProps.value[charId] !== undefined ? activeProps.value[charId]! : getDefaultProps(charId)
    const next = current.includes(propId)
      ? current.filter(item => item !== propId)
      : [...current, propId]
    activeProps.value = {
      ...activeProps.value,
      [charId]: next,
    }
    save()
  }

  function setOutfit(outfitId: string, charId: MascotCharacterId = character.value) {
    if (!charId || !outfitId) return
    const list = getOutfits(charId)
    if (list.length > 0 && !list.some(item => item.id === outfitId)) return
    guestOutfit.value = null
    if (getOutfit(charId) === outfitId && activeOutfits.value[charId] === outfitId) return
    activeOutfits.value = {
      ...activeOutfits.value,
      [charId]: outfitId,
    }
    save()
  }

  function wearGuestOutfit(charId: MascotCharacterId, id: string) {
    guestOutfit.value = { character: charId, id }
  }

  function toggleOutfit(charId: MascotCharacterId = character.value): string {
    const list = getOutfits(charId)
    if (!charId || list.length === 0) return ''
    const current = getOutfit(charId)
    const idx = list.findIndex(item => item.id === current)
    const next = list[(idx + 1) % list.length]?.id ?? list[0]!.id
    setOutfit(next, charId)
    return next
  }

  function flashProp(propId: string, durationMs: number) {
    if (propTimer) clearTimeout(propTimer)
    const target = character.value
    transientProp.value = { character: target, id: propId, until: Date.now() + durationMs }
    propTimer = setTimeout(() => {
      if (transientProp.value?.id === propId && transientProp.value.character === target) {
        transientProp.value = null
      }
      propTimer = null
    }, durationMs)
  }

  function say(payload: {
    key: MessageKey
    params?: Record<string, string | number>
    action?: MascotSpeechAction
    force?: boolean
  }): boolean {
    if (!payload.force && (!speechEnabled.value || displayMode.value !== 'expanded')) return false
    speech.value = {
      id: ++speechSeq,
      key: payload.key,
      params: payload.params,
      character: character.value,
      action: payload.action,
      createdAt: Date.now(),
    }
    return true
  }

  function clearSpeech() {
    speech.value = null
    const flash = transientProp.value
    const remainingMs = flash && flash.character === character.value ? flash.until - Date.now() : 0
    if (remainingMs > 120) {
      scheduleExpressionReset(remainingMs)
    } else {
      resetExpression()
    }
  }

  function triggerFx(kind: MascotParticleKind, count?: number) {
    pendingFx.value = { seq: ++fxSeq, kind, count }
  }

  function triggerClip(clip: MascotClipId) {
    pendingClip.value = { seq: ++clipSeq, clip }
  }

  const availableIds = computed(() => getEntries().map(item => item.id))

  return {
    character: skipHydrate(character),
    availableIds,
    mode: skipHydrate(mode),
    autoCollapsed: skipHydrate(autoCollapsed),
    displayMode,
    dockSide: skipHydrate(dockSide),
    bookmarkY: skipHydrate(bookmarkY),
    scale: skipHydrate(scale),
    gazeEnabled: skipHydrate(gazeEnabled),
    speechEnabled: skipHydrate(speechEnabled),
    reducedFps: skipHydrate(reducedFps),
    activeProps: skipHydrate(activeProps),
    effectiveProps,
    activeOutfits: skipHydrate(activeOutfits),
    currentOutfit,
    activeExpression: skipHydrate(activeExpression),
    isDozing: skipHydrate(isDozing),
    lastWakeAt: skipHydrate(lastWakeAt),
    hydrated: skipHydrate(hydrated),
    speech: skipHydrate(speech),
    pendingFx: skipHydrate(pendingFx),
    pendingClip: skipHydrate(pendingClip),
    load,
    save,
    syncManifest,
    syncDefaultProps,
    setCharacter,
    toggleCharacter,
    setMode,
    applyLayoutMode,
    restore,
    setDockSide,
    setBookmarkY,
    setScale,
    setGaze,
    setSpeech,
    setReducedFps,
    setExpression,
    recordWake,
    resetExpression,
    scheduleExpressionReset,
    hasProp,
    toggleProp,
    getOutfit,
    setOutfit,
    wearGuestOutfit,
    toggleOutfit,
    flashProp,
    say,
    clearSpeech,
    triggerFx,
    triggerClip,
  }
})

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  parseMotion3,
  resolveModelSpec,
  sampleSegments,
  validateModelSpec,
  type CubismMotion3Json,
  type Live2DModelManifest,
  type Live2DModelSpec,
} from '@hikarinagi/live2d-core'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearMascotBus, emitMascotEvent, onMascotEvent } from '~/features/mascot/bus'
import {
  getDefaultOutfit,
  getEntryMeta,
  getOutfits,
  isValidManifest,
  resetConfig,
  resolveModelUrl,
  resolveRelativeUrl,
  seedConfig,
  type MascotCharacterProfile,
  type MascotManifest,
  type MascotVariantPreset,
} from '~/features/mascot/config'
import {
  copyReaction,
  dozeReaction,
  entryKindLabelKey,
  eventReaction,
  getProps,
  greetingReaction,
  hoverHintReaction,
  longSessionReaction,
  randomEntryReaction,
  resetDialogueHistory,
  routeReaction,
  switchReaction,
  tabReturnReaction,
  wakeUpReaction,
  weatherReaction,
  zoneReaction,
} from '~/features/mascot/dialogue'
import {
  formatLocalDateKey,
  matchHoverHintTarget,
  resolveHolidayId,
  resolveTimeSlot,
  resolveWeatherTrigger,
} from '~/features/mascot/events'
import { MAX_SPEECH_HOLD_MS, useMascotActions } from '~/features/mascot/useMascotActions'
import {
  DOZE_ZZZ_INTERVAL_MS,
  HOLIDAY_GREET_DATE_KEY,
  IDLE_DOZE_MS,
  LONG_SESSION_THRESHOLD_MS,
  RAIN_COOLDOWN_MS,
  RAIN_TRIGGER_DELAY_MS,
  TAB_RETURN_THRESHOLD_MS,
  WEATHER_CACHE_KEY,
  fetchMascotRainStatus,
  fetchMascotWeather,
  isFocusRoute,
  isWeatherCooldownActive,
  resolveLighting,
  startsCollapsed,
  useMascotContext,
} from '~/features/mascot/useMascotContext'
import {
  extractClientIp,
  extractEdgeCoords,
  isPrivateOrLoopbackIp,
  isRainingWeather,
  parseCoords,
  roundCoord,
} from '~~/server/utils/mascot-weather'
import {
  HOVER_CLOSE_DELAY_MS,
  HOVER_OPEN_DELAY_MS,
  isInHoverBlock,
  useMascotHover,
} from '~/features/mascot/useMascotHover'
import { DEFAULT_EXPRESSION_ID, EXPRESSION_FALLBACK_HOLD_MS, useMascotStore } from '~/stores/mascot'
import { createSideResolver } from '~/features/mascot/gestures'
import mascotLocale from '~~/i18n/locales/zh-CN/mascot'

const WEB_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MASCOT_PUBLIC_DIR = path.join(WEB_ROOT, 'public/mascot')

async function loadDiskMascotAssets(): Promise<{
  manifest: MascotManifest
  profiles: Record<string, MascotCharacterProfile>
  models: Record<string, Live2DModelSpec>
}> {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(MASCOT_PUBLIC_DIR, 'manifest.json'), 'utf8'),
  ) as MascotManifest
  const profiles: Record<string, MascotCharacterProfile> = {}
  const models: Record<string, Live2DModelSpec> = {}

  for (const entry of manifest.entries) {
    const modelDiskPath = path.join(WEB_ROOT, 'public', entry.modelUrl)
    const modelDir = path.dirname(modelDiskPath)
    const raw = JSON.parse(fs.readFileSync(modelDiskPath, 'utf8')) as
      Live2DModelSpec | Live2DModelManifest
    models[entry.id] = await resolveModelSpec(raw, async relFile =>
      JSON.parse(fs.readFileSync(path.join(modelDir, relFile), 'utf8')),
    )
    if (entry.profileUrl) {
      const profileDiskPath = path.join(WEB_ROOT, 'public', entry.profileUrl)
      profiles[entry.id] = JSON.parse(
        fs.readFileSync(profileDiskPath, 'utf8'),
      ) as MascotCharacterProfile
    }
  }

  return { manifest, profiles, models }
}

const DISK_ASSETS = await loadDiskMascotAssets()

function seedRealMascotConfig() {
  resetConfig()
  seedConfig(DISK_ASSETS.manifest, DISK_ASSETS.profiles)
}

function collectLocaleLeafKeys(node: Record<string, unknown>, prefix = 'mascot'): Set<string> {
  const out = new Set<string>()
  function walk(obj: Record<string, unknown>, cur: string) {
    for (const [k, v] of Object.entries(obj)) {
      const next = `${cur}.${k}`
      if (typeof v === 'string') out.add(next)
      else if (v && typeof v === 'object') walk(v as Record<string, unknown>, next)
    }
  }
  walk(node, prefix)
  return out
}

function collectProfilePresets(profile: MascotCharacterProfile): MascotVariantPreset[] {
  const presets: MascotVariantPreset[] = []
  for (const preset of Object.values(profile.greetings.holidays)) {
    if (preset) presets.push(preset)
  }
  for (const list of Object.values(profile.greetings.timeSlots)) {
    presets.push(...list)
  }
  for (const list of Object.values(profile.weather)) {
    if (list) presets.push(...list)
  }
  for (const preset of Object.values(profile.hoverHints)) {
    if (preset) presets.push(preset)
  }
  for (const rule of profile.routes) {
    presets.push(rule.reaction)
  }
  for (const list of Object.values(profile.events)) {
    presets.push(...list)
  }
  for (const zone of Object.values(profile.zones)) {
    if (zone.streak) presets.push(...zone.streak)
    if (zone.bonus) presets.push(...zone.bonus)
    presets.push(...zone.normal)
  }
  return presets
}

describe('mascot store persistence and state', () => {
  beforeEach(() => {
    localStorage.clear()
    clearMascotBus()
    seedRealMascotConfig()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('persists settings to localStorage and clamps out-of-range values on load', () => {
    const store = useMascotStore()
    expect(store.dockSide).toBe('left')
    expect(store.scale).toBe(1.2)
    store.setCharacter('shion')
    store.setDockSide('right')
    store.setScale(1.8)
    store.setGaze(false)
    store.setSpeech(false)
    store.setReducedFps(true)
    store.toggleProp('prop_shiori_book')
    expect(store.scale).toBe(1.35)
    expect(store.hasProp('prop_shiori_book')).toBe(false)

    setActivePinia(createPinia())
    const reloaded = useMascotStore()
    reloaded.load()
    expect(reloaded.character).toBe('shion')
    expect(reloaded.dockSide).toBe('right')
    expect(reloaded.scale).toBe(1.35)
    expect(reloaded.gazeEnabled).toBe(false)
    expect(reloaded.speechEnabled).toBe(false)
    expect(reloaded.reducedFps).toBe(true)
    expect(reloaded.hasProp('prop_shiori_book')).toBe(false)
  })

  it('recovers gracefully from malformed localStorage payloads', () => {
    localStorage.setItem('hikari-mascot-v1', '{broken-json')
    const store = useMascotStore()
    expect(() => store.load()).not.toThrow()
    expect(store.character).toBe('shion')
    expect(store.dockSide).toBe('left')
    expect(store.scale).toBe(1.2)
  })

  it('auto-collapses expanded mascot on focus layouts and restores on exit', () => {
    expect(isFocusRoute('reader', '/light-novels/1/read')).toBe(true)
    expect(isFocusRoute('editor', '/articles/new')).toBe(true)
    expect(isFocusRoute('creator', '/create/wiki')).toBe(true)
    expect(isFocusRoute('default', '/galgames')).toBe(false)

    const store = useMascotStore()
    store.setMode('expanded')
    store.applyLayoutMode(true)
    expect(store.displayMode).toBe('bookmark')
    expect(store.mode).toBe('expanded')

    store.applyLayoutMode(false)
    expect(store.displayMode).toBe('expanded')

    store.setMode('hidden')
    store.applyLayoutMode(true)
    expect(store.displayMode).toBe('hidden')
  })

  it('starts collapsed on a personal space, whose tabs stand where she does, and nowhere beside it', () => {
    expect(startsCollapsed('default', '/space/1')).toBe(true)
    expect(startsCollapsed('default', '/space/1/')).toBe(true)
    expect(startsCollapsed('reader', '/light-novels/1/read')).toBe(true)
    expect(startsCollapsed('default', '/space/1/favorites/2')).toBe(false)
    expect(startsCollapsed('default', '/')).toBe(false)
    expect(isFocusRoute('default', '/space/1')).toBe(false)
  })

  it('stays open once a person opens her where she starts collapsed', () => {
    const store = useMascotStore()
    store.setMode('expanded')
    store.applyLayoutMode(true)
    store.restore()
    expect(store.displayMode).toBe('expanded')
  })

  it('toggles cleanly across manifest-ordered characters', () => {
    const store = useMascotStore()
    expect(store.character).toBe('shion')
    expect(store.toggleCharacter()).toBe('shiori')
    expect(store.character).toBe('shiori')
    expect(store.toggleCharacter()).toBe('shion')
    expect(store.character).toBe('shion')
  })

  it('supports temporary prop flashes', () => {
    const store = useMascotStore()
    expect(store.hasProp('prop_round_glasses')).toBe(false)
    store.flashProp('prop_round_glasses', 5000)
    expect(store.hasProp('prop_round_glasses')).toBe(true)
    vi.advanceTimersByTime(5100)
    expect(store.hasProp('prop_round_glasses')).toBe(false)
  })
})

describe('mascot dialogue, reactions, and event bus', () => {
  beforeEach(() => {
    clearMascotBus()
    resetDialogueHistory()
    seedRealMascotConfig()
  })

  it('exposes complete Shion and Shiori props from JSON profiles', () => {
    expect(getProps('shion').map(p => p.id)).toEqual(['prop_shiori_book', 'prop_round_glasses'])
    expect(getProps('shiori').map(p => p.id)).toEqual([])
  })

  it('selects expected reactions for hit zones and easter eggs without flashy switch FX', () => {
    const pull1 = zoneReaction('shion', 'ahoge', { streak: 1 })!
    expect(pull1.clip).toBe('ahogeRebound')

    const pull3 = zoneReaction('shion', 'ahoge', { streak: 3, random: 0 })!
    expect(pull3.expression).toBe('teary')
    expect(pull3.key).toMatch(/^mascot\.dialogue\.shion\.ahogeStreak[1-3]$/)

    const headpat = zoneReaction('shion', 'head', { random: 0 })!
    expect(headpat.clip).toBe('headpat')
    expect(headpat.fx).toBeUndefined()

    const book1 = zoneReaction('shion', 'prop_book', { streak: 1, random: 0 })!
    expect(['proud', 'curious', 'eureka']).toContain(book1.expression)
    expect(book1.clip).toBeUndefined()
    expect(book1.fx).toBeUndefined()

    const book3 = zoneReaction('shion', 'prop_book', { streak: 3 })!
    expect(book3.switchTo).toBe('shiori')
    expect(book3.clip).toBeUndefined()
    expect(book3.fx).toBeUndefined()
    expect(book3.expression).toBe('tsundere')

    const rareCheek = zoneReaction('shion', 'cheek', { random: 0.1 })!
    expect(['proud', 'smug_cat']).toContain(rareCheek.expression)
    expect(rareCheek.tempProp?.id).toBe('prop_round_glasses')

    const shioriPat1 = zoneReaction('shiori', 'head', { streak: 1, random: 0 })!
    expect(shioriPat1.expression).toBe('glare')
    expect(shioriPat1.clip).toBe('handStop')
    expect(shioriPat1.key).toMatch(/^mascot\.dialogue\.shiori\.headpat\d+$/)
    expect(shioriPat1.fx).toBeUndefined()

    const shioriPat3 = zoneReaction('shiori', 'head', { streak: 3, random: 0 })!
    expect(shioriPat3.expression).toBe('shy')
    expect(shioriPat3.clip).toBe('shyGuard')
    expect(shioriPat3.key).toMatch(/^mascot\.dialogue\.shiori\.headpatGentle[1-4]$/)
    expect(shioriPat3.fx).toBeUndefined()

    const rain = weatherReaction('shiori', 'rain', () => 0)!
    expect(rain.expression).toBe('flustered')
    expect(rain.fx).toBe('rain')
    expect(rain.key).toBe('mascot.dialogue.shiori.weatherRain1')
  })

  it('selects localized reactions for greetings, routes, random entries, and site events', () => {
    for (const char of ['shion', 'shiori'] as const) {
      for (const hour of [2, 8, 14, 20]) {
        expect(greetingReaction(char, hour)?.clip).toBeUndefined()
      }
    }
    expect(greetingReaction('shion', 8)?.action).toBeUndefined()
    expect(greetingReaction('shion', 8, false)?.action).toBeUndefined()
    expect(greetingReaction('shion', 8, true)?.action?.kind).toBe('checkin')
    expect(['gloom', 'sigh']).toContain(greetingReaction('shiori', 2, true)?.expression)
    expect(routeReaction('shion', '/galgames')?.expression).toBe('eureka')
    expect(routeReaction('shion', '/galgames')?.clip).toBeUndefined()
    expect(routeReaction('shiori', '/search')?.expression).toBe('smug')
    expect(routeReaction('shiori', '/search')?.clip).toBeUndefined()
    expect(routeReaction('shion', '/posts/1')?.key).toBe('mascot.dialogue.shion.routeCommunity')
    expect(routeReaction('shiori', '/topics/1')?.key).toBe('mascot.dialogue.shiori.routeCommunity')
    expect(routeReaction('shion', '/sections/1')?.key).toBe('mascot.dialogue.shion.routeCommunity')
    expect(routeReaction('shion', '/feed')).toBeNull()

    const checkin = eventReaction('shion', 'checkin:success', { points: 25 })
    expect(checkin?.params).toEqual({ points: 25 })
    expect(checkin?.fx).toBeUndefined()

    expect(eventReaction('shion', 'lottery:win', {})?.fx).toBeUndefined()
    expect(eventReaction('shiori', 'lottery:miss', {})?.expression).toBe('sigh')
    expect(eventReaction('shiori', 'nsfw:toggle', { revealed: true })?.expression).toBe('glare')
    expect(eventReaction('shiori', 'nsfw:toggle', { revealed: true })?.clip).toBe('handStop')

    expect(entryKindLabelKey('galgame')).toBe('mascot.entryKind.galgame')
    expect(entryKindLabelKey('light_novel')).toBe('mascot.entryKind.lightNovel')
    expect(entryKindLabelKey('manga')).toBe('mascot.entryKind.manga')

    const rec = randomEntryReaction(
      'shion',
      { kind: 'galgame', id: 101, title: 'Sample Work', path: '/galgames/101' },
      'Galgame',
      () => 0,
    )!
    expect(rec.action).toEqual({
      kind: 'navigate',
      labelKey: 'mascot.speech.actions.openEntry',
      to: '/galgames/101',
    })
    expect(rec.params).toEqual({ kind: 'Galgame', title: 'Sample Work' })
    expect(randomEntryReaction('shiori', null)?.key).toBe('mascot.dialogue.shiori.randomEntryEmpty')

    const toShiori = switchReaction('shiori')!
    const toShion = switchReaction('shion')!
    expect(toShiori.clip).toBeUndefined()
    expect(toShiori.fx).toBeUndefined()
    expect(toShion.clip).toBeUndefined()
    expect(toShion.fx).toBeUndefined()
  })

  it('dispatches and unsubscribes typed mascot bus events cleanly', () => {
    const received: number[] = []
    const off = onMascotEvent('checkin:success', payload => {
      received.push(payload.points ?? 0)
    })
    emitMascotEvent('checkin:success', { points: 18 })
    off()
    emitMascotEvent('checkin:success', { points: 30 })
    expect(received).toEqual([18])
  })

  it('resolves distinct theme lighting for light, dark, and reader modes', () => {
    const light = resolveLighting(false, false)
    const dark = resolveLighting(true, false)
    const reader = resolveLighting(false, true)
    expect(dark.brightness).toBeLessThan(light.brightness)
    expect(dark.rimStrength).toBeGreaterThan(0)
    expect(reader.ambientTint[0]).toBeGreaterThan(reader.ambientTint[2])
  })

  it('keeps zh-CN mascot locale pack free of middle dots', () => {
    const serialized = JSON.stringify(mascotLocale)
    expect(serialized).not.toContain('\u00b7')
    expect(translate('mascot.character.shion.name')).toBe('星见书音')
    expect(translate('mascot.character.shiori.name')).toBe('小栞（人形）')
  })

  it('tracks rectangular hover block with 80ms open and 480ms close hysteresis', () => {
    vi.useFakeTimers()
    const stageRect = { left: 12, right: 252, top: 580, bottom: 900 }
    const railRect = { left: 256, right: 296, top: 640, bottom: 888 }

    expect(isInHoverBlock(254, 700, [stageRect, railRect])).toBe(true)
    expect(isInHoverBlock(310, 700, [stageRect, railRect])).toBe(true)
    expect(isInHoverBlock(340, 700, [stageRect, railRect])).toBe(false)

    const stageEl = document.createElement('div')
    const railEl = document.createElement('div')
    stageEl.getBoundingClientRect = () => ({
      ...stageRect,
      width: 240,
      height: 320,
      x: 12,
      y: 580,
      toJSON: () => ({}),
    })
    railEl.getBoundingClientRect = () => ({
      ...railRect,
      width: 40,
      height: 248,
      x: 256,
      y: 640,
      toJSON: () => ({}),
    })

    const locked = ref(false)
    const scope = effectScope()
    const state = scope.run(() =>
      useMascotHover({
        stageRef: ref(stageEl),
        railRef: ref(railEl),
        active: () => true,
        locked: () => locked.value,
      }),
    )!

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 120, clientY: 700 }))
    expect(state.hovered.value).toBe(false)
    vi.advanceTimersByTime(HOVER_OPEN_DELAY_MS)
    expect(state.hovered.value).toBe(true)

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 500, clientY: 200 }))
    vi.advanceTimersByTime(HOVER_CLOSE_DELAY_MS - 100)
    expect(state.hovered.value).toBe(true)

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 270, clientY: 720 }))
    vi.advanceTimersByTime(HOVER_CLOSE_DELAY_MS)
    expect(state.hovered.value).toBe(true)

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 500, clientY: 200 }))
    vi.advanceTimersByTime(HOVER_CLOSE_DELAY_MS)
    expect(state.hovered.value).toBe(false)

    locked.value = true
    nextTick().catch(() => {})
    vi.advanceTimersByTime(0)
    scope.stop()
    vi.useRealTimers()
  })

  it('drives procedural idle drowsiness from default expression and wakes on default', () => {
    vi.useFakeTimers()
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')
    store.setExpression('wink')

    const route = reactive({ path: '/setting', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useColorMode', () => colorMode)

    let ctx!: ReturnType<typeof useMascotContext>
    const Host = defineComponent({
      setup() {
        ctx = useMascotContext()
        return () => null
      },
    })
    const wrapper = mount(Host)
    store.setMode('expanded')
    store.setExpression('wink')
    store.pendingClip = null

    vi.advanceTimersByTime(IDLE_DOZE_MS + 1000)
    expect(store.isDozing).toBe(true)
    expect(store.activeExpression).toBe(DEFAULT_EXPRESSION_ID)
    expect(store.pendingClip).toBeNull()
    expect(store.pendingFx?.kind).toBe('zzz')
    expect(store.pendingFx?.count).toBe(4)

    const initialSeq = store.pendingFx!.seq
    vi.advanceTimersByTime(DOZE_ZZZ_INTERVAL_MS)
    expect(store.isDozing).toBe(true)
    expect(store.pendingFx?.kind).toBe('zzz')
    expect(store.pendingFx!.seq).toBeGreaterThan(initialSeq)
    expect(store.pendingFx?.count).toBeGreaterThanOrEqual(2)
    expect(store.pendingFx?.count).toBeLessThanOrEqual(3)

    ctx.markActive()
    expect(store.isDozing).toBe(false)
    expect(store.pendingClip?.clip).toBe('wakeUp')
    expect(store.activeExpression).toBe(DEFAULT_EXPRESSION_ID)

    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('leaves her open through the tabs of one space, and collapses her again on the next visit', async () => {
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    const route = reactive({ path: '/space/1', meta: { layout: 'default' } })
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useColorMode', () => reactive({ value: 'light' }))

    const wrapper = mount(
      defineComponent({
        setup() {
          useMascotContext()
          return () => null
        },
      }),
    )
    store.setMode('expanded')
    store.applyLayoutMode(true)
    store.restore()

    route.meta = { layout: 'default' }
    await nextTick()
    expect(store.displayMode).toBe('expanded')

    route.path = '/'
    await nextTick()
    expect(store.displayMode).toBe('expanded')

    route.path = '/space/1'
    await nextTick()
    expect(store.displayMode).toBe('bookmark')
    expect(store.mode).toBe('expanded')

    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('returns reaction expression to default on clearSpeech or fallback timeout when speech is disabled', () => {
    vi.useFakeTimers()
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')

    const route = reactive({ path: '/setting', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useColorMode', () => colorMode)

    let ctx!: ReturnType<typeof useMascotContext>
    const Host = defineComponent({
      setup() {
        ctx = useMascotContext()
        return () => null
      },
    })
    const wrapper = mount(Host)
    store.setMode('expanded')

    const headReact1 = zoneReaction('shion', 'head', { random: 0 })!
    ctx.applyReaction(headReact1)
    expect(store.activeExpression).toBe(headReact1.expression)
    expect(store.speech).not.toBeNull()

    store.clearSpeech()
    expect(store.speech).toBeNull()
    expect(store.activeExpression).toBe(DEFAULT_EXPRESSION_ID)

    store.setSpeech(false)
    const headReact2 = zoneReaction('shion', 'head', { random: 0 })!
    ctx.applyReaction(headReact2)
    expect(store.speech).toBeNull()
    expect(store.activeExpression).toBe(headReact2.expression)
    vi.advanceTimersByTime(EXPRESSION_FALLBACK_HOLD_MS - 50)
    expect(store.activeExpression).toBe(headReact2.expression)
    vi.advanceTimersByTime(100)
    expect(store.activeExpression).toBe(DEFAULT_EXPRESSION_ID)

    const rareCheekReact = zoneReaction('shion', 'cheek', { random: 0.1 })!
    ctx.applyReaction(rareCheekReact)
    expect(store.activeExpression).toBe(rareCheekReact.expression)
    vi.advanceTimersByTime(6400)
    expect(store.activeExpression).toBe(rareCheekReact.expression)
    vi.advanceTimersByTime(200)
    expect(store.activeExpression).toBe(DEFAULT_EXPRESSION_ID)

    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('defers greeting until greetOnce and only greets once while respecting existing speech', () => {
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')

    const route = reactive({ path: '/', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useColorMode', () => colorMode)

    let ctx!: ReturnType<typeof useMascotContext>
    const Host = defineComponent({
      setup() {
        ctx = useMascotContext()
        return () => null
      },
    })
    const wrapper = mount(Host)

    expect(store.speech).toBeNull()
    ctx.greetOnce()
    const firstId = store.speech?.id
    expect(firstId).toBeDefined()

    ctx.greetOnce()
    expect(store.speech?.id).toBe(firstId)
    wrapper.unmount()

    setActivePinia(createPinia())
    const secondStore = useMascotStore()
    secondStore.setMode('expanded')
    secondStore.say({ key: 'mascot.dialogue.shion.bodyPoke1' })
    const presetId = secondStore.speech?.id
    vi.stubGlobal('useMascotStore', () => secondStore)

    let ctx2!: ReturnType<typeof useMascotContext>
    const Host2 = defineComponent({
      setup() {
        ctx2 = useMascotContext()
        return () => null
      },
    })
    const wrapper2 = mount(Host2)
    ctx2.greetOnce()
    expect(secondStore.speech?.id).toBe(presetId)

    wrapper2.unmount()
    vi.unstubAllGlobals()
  })

  it('keeps useMascotHover inactive while stageReady is false and activates cleanly once ready', () => {
    vi.useFakeTimers()
    const stageRect = { left: 12, right: 252, top: 580, bottom: 900 }
    const stageEl = document.createElement('div')
    stageEl.getBoundingClientRect = () => ({
      ...stageRect,
      width: 240,
      height: 320,
      x: 12,
      y: 580,
      toJSON: () => ({}),
    })

    const ready = ref(false)
    const scope = effectScope()
    const state = scope.run(() =>
      useMascotHover({
        stageRef: ref(stageEl),
        railRef: ref(null),
        active: () => ready.value,
        locked: () => false,
      }),
    )!

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 120, clientY: 700 }))
    vi.advanceTimersByTime(HOVER_OPEN_DELAY_MS + 100)
    expect(state.hovered.value).toBe(false)

    ready.value = true
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 120, clientY: 700 }))
    vi.advanceTimersByTime(HOVER_OPEN_DELAY_MS)
    expect(state.hovered.value).toBe(true)

    scope.stop()
    vi.useRealTimers()
  })

  it('resets stuck speechHover across speech changes and enforces MAX_SPEECH_HOLD_MS cap', async () => {
    vi.useFakeTimers()
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')

    const route = reactive({ path: '/', meta: { layout: 'default' } })
    const stageReady = ref(true)
    const auth = reactive<{ user: { id: number } | null }>({ user: null })
    const openCheckin = vi.fn()
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => auth)
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useCheckin', () => ({ open: openCheckin }))

    let actions!: ReturnType<typeof useMascotActions>
    const scope = effectScope()
    scope.run(() => {
      actions = useMascotActions(vi.fn(), vi.fn(), stageReady)
    })

    actions.onSpeechAction({ kind: 'checkin', labelKey: 'mascot.speech.actions.checkin' })
    expect(openCheckin).not.toHaveBeenCalled()

    auth.user = { id: 1 }
    actions.onSpeechAction({ kind: 'checkin', labelKey: 'mascot.speech.actions.checkin' })
    expect(openCheckin).toHaveBeenCalledTimes(1)

    store.say({ key: 'mascot.dialogue.shion.bodyPoke1' })
    await nextTick()
    actions.speechHover.value = true

    store.say({ key: 'mascot.dialogue.shion.headpat1' })
    await nextTick()
    expect(actions.speechHover.value).toBe(false)

    actions.onSpeechDone()
    vi.advanceTimersByTime(6600)
    expect(store.speech).toBeNull()

    store.say({ key: 'mascot.dialogue.shion.bodyPoke1' })
    await nextTick()
    actions.speechHover.value = true
    vi.advanceTimersByTime(MAX_SPEECH_HOLD_MS + 2500)
    expect(store.speech).toBeNull()

    scope.stop()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('validates manifest, Schema v4 models, declarative motion3 bindings, and 100% profile-to-model/locale integrity', () => {
    expect(isValidManifest(DISK_ASSETS.manifest)).toBe(true)

    const localeKeys = collectLocaleLeafKeys(mascotLocale as unknown as Record<string, unknown>)

    const exprSetByChar = new Map<string, Set<string>>()
    const motionSetByChar = new Map<string, Set<string>>()

    for (const entry of DISK_ASSETS.manifest.entries) {
      const meta = getEntryMeta(entry)
      expect(meta.nameKey && localeKeys.has(meta.nameKey)).toBe(true)
      expect(meta.shortNameKey && localeKeys.has(meta.shortNameKey)).toBe(true)
      expect(meta.switchToLabelKey && localeKeys.has(meta.switchToLabelKey)).toBe(true)

      const model = DISK_ASSETS.models[entry.id]!
      const validation = validateModelSpec(model)
      expect(validation.issues).toEqual([])
      expect(validation.valid).toBe(true)
      expect(model.pose?.groups.length).toBe(2)
      expect(model.physics?.PhysicsSettings.length).toBeGreaterThanOrEqual(8)

      const defIds = new Set(model.deformers.map(d => d.id))
      expect(defIds.has('DefArmUpperL') && defIds.has('DefArmForearmL')).toBe(true)
      expect(defIds.has('DefArmUpperR') && defIds.has('DefArmForearmR')).toBe(true)
      expect(defIds.has('DefLegsGrounded')).toBe(true)
      expect(model.symmetry?.negateParams?.length).toBeGreaterThan(0)
      expect(model.symmetry?.swapParams?.length).toBeGreaterThan(0)

      if (entry.id === 'shiori') {
        const meshOrder = new Map(model.meshes.map(m => [m.id, m.drawOrder]))
        const skirtOrder = meshOrder.get('skirt_pleated')!
        for (const armId of ['arm_upper_R', 'arm_forearm_R', 'arm_upper_L', 'arm_forearm_L']) {
          expect(meshOrder.get(armId)!, `${armId} must draw behind skirt_pleated`).toBeLessThan(
            skirtOrder,
          )
        }
      }

      const motions = model.motions ?? []
      expect(motions.some(m => m.group === 'Idle')).toBe(true)
      expect(motions.some(m => m.id === 'doze')).toBe(true)

      const motionIds = new Set<string>()
      for (const spec of motions) {
        motionIds.add(spec.id)
        const resolvedUrl = resolveRelativeUrl(entry.modelUrl, spec.file)
        const diskPath = path.join(WEB_ROOT, 'public', resolvedUrl)
        expect(fs.existsSync(diskPath), `Missing motion3 file ${diskPath}`).toBe(true)
        const raw = JSON.parse(fs.readFileSync(diskPath, 'utf8')) as CubismMotion3Json
        expect(raw.Version).toBe(3)
        const parsed = parseMotion3(raw, spec.id, {
          group: spec.group,
          loop: spec.loop,
          fadeIn: spec.fadeIn,
          fadeOut: spec.fadeOut,
        })
        expect(parsed.duration).toBeGreaterThan(0)
        for (const track of parsed.tracks) {
          expect(Number.isFinite(sampleSegments(track.segments, parsed.duration * 0.5))).toBe(true)
        }
      }

      const exprs = model.expressions ?? []
      expect(exprs.some(e => e.id === 'default')).toBe(true)
      expect(exprs.some(e => e.id === 'doze')).toBe(true)
      exprSetByChar.set(entry.id, new Set(exprs.map(e => e.id)))
      motionSetByChar.set(entry.id, motionIds)
    }

    for (const entry of DISK_ASSETS.manifest.entries) {
      const profile = DISK_ASSETS.profiles[entry.id]!
      const model = DISK_ASSETS.models[entry.id]!
      const partMap = new Map(model.parts.map(p => [p.id, p]))
      const physicsIds = new Set((model.physics?.PhysicsSettings ?? []).map(s => s.Id))
      const hitAreaNames = new Set((model.hitAreas ?? []).map(h => h.name))

      expect(profile.schema).toBe(1)
      expect(profile.id).toBe(entry.id)
      expect(profile.zones[profile.defaultZone]).toBeDefined()

      for (const prop of profile.props) {
        expect(localeKeys.has(prop.labelKey)).toBe(true)
        const part = partMap.get(prop.id)
        expect(part, `Missing model part for prop "${prop.id}"`).toBeDefined()
        expect((part?.opacity ?? 1) > 0.5).toBe(prop.defaultVisible)
      }

      const ownExprs = exprSetByChar.get(entry.id)!
      const ownMotions = motionSetByChar.get(entry.id)!
      const referencedOwnExprs = new Set<string>(['doze'])

      for (const preset of collectProfilePresets(profile)) {
        expect(localeKeys.has(preset.key), `Missing locale key "${preset.key}"`).toBe(true)

        const targetChar = preset.switchTo ?? entry.id
        const targetExprs = exprSetByChar.get(targetChar)
        expect(
          targetExprs?.has(preset.expression),
          `Unknown expression "${preset.expression}" for ${targetChar}`,
        ).toBe(true)
        if (targetChar === entry.id) referencedOwnExprs.add(preset.expression)

        if (preset.clip) {
          const targetMotions = motionSetByChar.get(targetChar)
          expect(
            targetMotions?.has(preset.clip),
            `Unknown clip "${preset.clip}" for ${targetChar}`,
          ).toBe(true)
        }
        if (preset.tempProp) {
          expect(partMap.has(preset.tempProp.id)).toBe(true)
        }
      }

      for (const [zoneKey, zone] of Object.entries(profile.zones)) {
        expect(
          hitAreaNames.has(zoneKey),
          `Missing model hitArea "${zoneKey}" for ${entry.id}`,
        ).toBe(true)
        if (zone.dragRig) {
          expect(
            physicsIds.has(zone.dragRig),
            `Unknown dragRig "${zone.dragRig}" for ${entry.id}`,
          ).toBe(true)
        }
        if (zone.dragReleaseClip) {
          expect(ownMotions.has(zone.dragReleaseClip)).toBe(true)
        }
      }

      for (const exprId of ownExprs) {
        expect(
          referencedOwnExprs.has(exprId),
          `Unused model expression "${exprId}" for ${entry.id}`,
        ).toBe(true)
      }
    }
  })

  it('keeps runtime host code free of character, prop, and clip hardcoding', () => {
    const targets = [
      path.join(WEB_ROOT, 'app/features/mascot'),
      path.join(WEB_ROOT, 'app/components/mascot'),
      path.join(WEB_ROOT, 'app/stores/mascot.ts'),
    ]
    const bannedPattern =
      /\b(shion|shiori|prop_book|prop_glasses|prop_pages|prop_round_glasses|ahogeRebound|pageTransform|waveGreet|shyGuard|armsCross|handStop|proudHip|sighDrop|happyBounce|headTilt)\b/i

    function scan(targetPath: string) {
      const stat = fs.statSync(targetPath)
      if (stat.isDirectory()) {
        for (const item of fs.readdirSync(targetPath)) {
          scan(path.join(targetPath, item))
        }
        return
      }
      if (!/\.(ts|vue)$/.test(targetPath)) return
      const content = fs.readFileSync(targetPath, 'utf8')
      expect(bannedPattern.test(content), `Hardcoded mascot token found in ${targetPath}`).toBe(
        false,
      )
    }

    for (const target of targets) scan(target)
  })

  it('resolves coarse location headers and classifies rain WMO weather codes cleanly', () => {
    expect(isRainingWeather(0)).toBe(false)
    expect(isRainingWeather(3)).toBe(false)
    expect(isRainingWeather(45)).toBe(false)
    expect(isRainingWeather(71)).toBe(false)
    expect(isRainingWeather(85)).toBe(false)
    expect(isRainingWeather(null, 0, 0)).toBe(false)

    expect(isRainingWeather(51)).toBe(true)
    expect(isRainingWeather(61)).toBe(true)
    expect(isRainingWeather(80)).toBe(true)
    expect(isRainingWeather(95)).toBe(true)
    expect(isRainingWeather(3, 0.2, 0)).toBe(true)
    expect(isRainingWeather(3, 0, 0.4)).toBe(true)

    expect(roundCoord(31.2304)).toBe(31.2)
    expect(parseCoords('35.6762', '139.6503')).toEqual({ lat: 35.7, lon: 139.7 })
    expect(parseCoords('0', '0')).toBeNull()
    expect(parseCoords('99', '120')).toBeNull()
    expect(parseCoords('', '120')).toBeNull()

    expect(
      extractEdgeCoords({
        'cf-iplatitude': '31.2304',
        'cf-iplongitude': '121.4737',
      }),
    ).toEqual({ lat: 31.2, lon: 121.5 })
    expect(
      extractEdgeCoords({
        'x-vercel-ip-latitude': '35.6895',
        'x-vercel-ip-longitude': '139.6917',
      }),
    ).toEqual({ lat: 35.7, lon: 139.7 })

    expect(extractClientIp({ 'cf-connecting-ip': '203.0.113.9' })).toBe('203.0.113.9')
    expect(extractClientIp({ 'x-forwarded-for': '198.51.100.7, 10.0.0.1' })).toBe('198.51.100.7')

    expect(isPrivateOrLoopbackIp('127.0.0.1')).toBe(true)
    expect(isPrivateOrLoopbackIp('::1')).toBe(true)
    expect(isPrivateOrLoopbackIp('::ffff:127.0.0.1')).toBe(true)
    expect(isPrivateOrLoopbackIp('192.168.1.50')).toBe(true)
    expect(isPrivateOrLoopbackIp('172.18.0.1')).toBe(true)
    expect(isPrivateOrLoopbackIp('203.0.113.9')).toBe(false)
  })

  it('triggers Shiori rain easter egg from real weather after speech clears and honors cooldown', async () => {
    vi.useFakeTimers()
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')
    store.setCharacter('shion')

    const route = reactive({ path: '/setting', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    const fetchRain = vi.fn(async () => true)
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useColorMode', () => colorMode)

    const Host = defineComponent({
      setup() {
        useMascotContext({ fetchRain })
        return () => null
      },
    })
    const wrapper = mount(Host)

    await vi.advanceTimersByTimeAsync(RAIN_TRIGGER_DELAY_MS + 200)
    expect(store.pendingFx).toBeNull()

    store.setCharacter('shiori')
    store.say({ key: 'mascot.dialogue.shiori.switchIn1' })
    await nextTick()
    await vi.advanceTimersByTimeAsync(RAIN_TRIGGER_DELAY_MS + 200)
    expect(store.pendingFx).toBeNull()

    store.clearSpeech()
    await nextTick()
    await vi.advanceTimersByTimeAsync(RAIN_TRIGGER_DELAY_MS + 50)
    expect(fetchRain).toHaveBeenCalled()
    expect(store.pendingFx?.kind).toBe('rain')
    expect(['flustered', 'gloom']).toContain(store.activeExpression)
    expect(store.speech?.key).toMatch(/^mascot\.dialogue\.shiori\.weatherRain[12]$/)
    expect(isWeatherCooldownActive('shiori', 'rain')).toBe(true)

    store.pendingFx = null
    store.clearSpeech()
    store.setCharacter('shion')
    await nextTick()
    store.setCharacter('shiori')
    await nextTick()
    await vi.advanceTimersByTimeAsync(RAIN_TRIGGER_DELAY_MS + 100)
    expect(store.pendingFx).toBeNull()

    vi.advanceTimersByTime(RAIN_COOLDOWN_MS + 1000)
    expect(isWeatherCooldownActive('shiori', 'rain')).toBe(false)

    sessionStorage.clear()
    const weatherFetcher = vi.fn(async () => ({ raining: true }))
    expect(await fetchMascotRainStatus(weatherFetcher)).toBe(true)
    expect(await fetchMascotRainStatus(weatherFetcher)).toBe(true)
    expect(weatherFetcher).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem(WEATHER_CACHE_KEY)).toBeTruthy()

    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('removes manual raindrop and pomodoro controls from ControlsBar component source', () => {
    const controlsPath = path.join(WEB_ROOT, 'app/components/mascot/ControlsBar.vue')
    const src = fs.readFileSync(controlsPath, 'utf8')
    expect(src).not.toContain('CloudRain')
    expect(src).not.toContain('raindrop')
    expect(src).not.toContain('Timer')
    expect(src).not.toContain('pomodoro')
    expect(src).toContain('propList.length > 0')
    expect(src).toContain('Dices')
    expect(src).toContain('randomEntry')
  })

  it('covers 19 anatomical & prop hit zones with non-repeating multi-variant lines for both characters', () => {
    resetDialogueHistory()
    const allZones = [
      'ahoge',
      'head',
      'hair_accessory',
      'hair',
      'ear',
      'eye',
      'cheek',
      'mouth',
      'face',
      'neck',
      'chest',
      'belly',
      'arm',
      'hand',
      'skirt',
      'thigh',
      'prop_book',
      'prop_glasses',
      'body',
    ] as const

    for (const char of ['shion', 'shiori'] as const) {
      for (const zone of allZones) {
        const first = zoneReaction(char, zone, { random: 0.99 })!
        const second = zoneReaction(char, zone, { random: 0.99 })!
        expect(first.key.startsWith(`mascot.dialogue.${char}.`)).toBe(true)
        expect(second.key.startsWith(`mascot.dialogue.${char}.`)).toBe(true)
        expect(second.key).not.toBe(first.key)
      }
    }
  })

  it('classifies time windows, solar/lunar holidays, weather triggers, and hover targets', () => {
    expect(resolveTimeSlot(6)).toBe('dawn')
    expect(resolveTimeSlot(9)).toBe('morning')
    expect(resolveTimeSlot(12)).toBe('noon')
    expect(resolveTimeSlot(15)).toBe('afternoon')
    expect(resolveTimeSlot(19)).toBe('evening')
    expect(resolveTimeSlot(22)).toBe('lateNight')
    expect(resolveTimeSlot(2)).toBe('midnight')

    expect(formatLocalDateKey(new Date(2026, 0, 1))).toBe('2026-01-01')
    expect(resolveHolidayId(new Date(2026, 0, 1))).toBe('newYear')
    expect(resolveHolidayId(new Date(2026, 1, 17))).toBe('springFestival')
    expect(resolveHolidayId(new Date(2026, 2, 3))).toBe('lantern')
    expect(resolveHolidayId(new Date(2026, 5, 19))).toBe('dragonBoat')
    expect(resolveHolidayId(new Date(2026, 7, 19))).toBe('qixi')
    expect(resolveHolidayId(new Date(2026, 8, 25))).toBe('midAutumn')
    expect(resolveHolidayId(new Date(2026, 9, 31))).toBe('halloween')
    expect(resolveHolidayId(new Date(2026, 11, 25))).toBe('christmas')

    expect(
      resolveWeatherTrigger({
        raining: true,
        condition: 'storm',
        weather_code: 95,
        temperature: 22,
      }),
    ).toBe('storm')
    expect(
      resolveWeatherTrigger({
        raining: false,
        condition: 'snow',
        weather_code: 73,
        temperature: 2,
      }),
    ).toBe('snow')
    expect(
      resolveWeatherTrigger({
        raining: false,
        condition: 'cloudy',
        weather_code: 3,
        temperature: 34,
      }),
    ).toBe('hot')
    expect(
      resolveWeatherTrigger({
        raining: false,
        condition: 'cloudy',
        weather_code: 3,
        temperature: 1,
      }),
    ).toBe('cold')
    expect(
      resolveWeatherTrigger({
        raining: false,
        condition: 'clear',
        weather_code: 0,
        temperature: 21,
      }),
    ).toBe('sunny')

    expect(weatherReaction('shion', 'storm')?.key).toBe('mascot.dialogue.shion.weatherStorm')
    expect(weatherReaction('shion', 'sunny')).toBeNull()
    expect(weatherReaction('shiori', 'sunny')?.key).toBe('mascot.dialogue.shiori.weatherSunny')

    const galLink = document.createElement('a')
    galLink.setAttribute('href', '/galgames')
    expect(matchHoverHintTarget(galLink)).toBe('galgames')

    const searchInput = document.createElement('input')
    searchInput.setAttribute('type', 'search')
    expect(matchHoverHintTarget(searchInput)).toBe('search')

    const footer = document.createElement('footer')
    const footerSpan = document.createElement('span')
    footer.appendChild(footerSpan)
    expect(matchHoverHintTarget(footerSpan)).toBe('footer')
  })

  it('suppresses zone tap speech bubble flash right after waking up from doze', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-15T10:00:00Z'))
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')
    store.setCharacter('shion')

    const route = reactive({ path: '/', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    const stageReady = ref(true)
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useCheckin', () => ({ open: vi.fn() }))
    vi.stubGlobal('useColorMode', () => colorMode)
    vi.stubGlobal('useLocaleText', () => ({ t: (k: string) => k }))
    vi.stubGlobal('navigateTo', vi.fn())

    let ctx!: ReturnType<typeof useMascotContext>
    let actions!: ReturnType<typeof useMascotActions>
    const Host = defineComponent({
      setup() {
        ctx = useMascotContext()
        actions = useMascotActions(ctx.applyReaction, ctx.markActive, stageReady)
        return () => null
      },
    })
    const wrapper = mount(Host)

    vi.advanceTimersByTime(IDLE_DOZE_MS + 1100)
    expect(store.isDozing).toBe(true)
    store.clearSpeech()

    ctx.markActive()
    expect(store.isDozing).toBe(false)
    expect(store.lastWakeAt).toBeGreaterThan(0)
    const wakeKey = store.speech?.key
    expect(wakeKey).toMatch(/^mascot\.dialogue\.shion\.wakeUp[1-3]$/)

    actions.onInteract('head', 1)
    expect(store.speech?.key).toBe(wakeKey)

    vi.advanceTimersByTime(500)
    store.clearSpeech()
    actions.onInteract('head', 1)
    expect(store.speech?.key).toMatch(/^mascot\.dialogue\.shion\.headpat\d+$/)

    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('triggers rich context events (copy, tab return, 45m break, daily holiday) and fetches random work entries', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-25T10:00:00Z'))
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')
    store.setCharacter('shion')

    const route = reactive({ path: '/', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    const stageReady = ref(true)
    const mockFetch = vi.fn(async () => ({
      entry: { kind: 'light_novel', id: 77, title: 'Sample LN', path: '/light-novels/77' },
    }))
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useCheckin', () => ({ open: vi.fn() }))
    vi.stubGlobal('useColorMode', () => colorMode)
    vi.stubGlobal('useLocaleText', () => ({ t: (k: string) => k }))
    vi.stubGlobal('navigateTo', vi.fn())
    vi.stubGlobal('$fetch', mockFetch)

    let ctx!: ReturnType<typeof useMascotContext>
    let actions!: ReturnType<typeof useMascotActions>
    const Host = defineComponent({
      setup() {
        ctx = useMascotContext({
          fetchWeather: async () => ({
            raining: false,
            condition: 'cloudy',
            weather_code: 3,
            temperature: 18,
          }),
        })
        actions = useMascotActions(ctx.applyReaction, ctx.markActive, stageReady)
        return () => null
      },
    })
    const wrapper = mount(Host)

    ctx.greetOnce(new Date(2026, 11, 25, 10, 0))
    expect(store.speech?.key).toBe('mascot.dialogue.shion.holidayChristmas')
    expect(localStorage.getItem(HOLIDAY_GREET_DATE_KEY)).toBe('2026-12-25')
    store.clearSpeech()

    window.dispatchEvent(new Event('copy'))
    expect(store.speech?.key).toMatch(/^mascot\.dialogue\.shion\.copy[1-3]$/)
    store.clearSpeech()

    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(TAB_RETURN_THRESHOLD_MS + 10_000)
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(store.speech?.key).toMatch(/^mascot\.dialogue\.shion\.tabReturn[1-3]$/)
    store.clearSpeech()

    const steps = LONG_SESSION_THRESHOLD_MS / 60_000
    for (let i = 0; i < steps; i++) {
      ctx.markActive()
      vi.advanceTimersByTime(60_000)
    }
    expect(store.speech?.key).toMatch(/^mascot\.dialogue\.shion\.longSession[1-2]$/)
    store.clearSpeech()

    await actions.onRandomEntry()
    expect(mockFetch).toHaveBeenCalledWith('/api/mascot/random-entry', { query: { exclude: '/' } })
    expect(store.speech?.key).toMatch(/^mascot\.dialogue\.shion\.randomEntry[1-3]$/)
    expect(store.speech?.action?.to).toBe('/light-novels/77')

    const wFetch = vi.fn(async () => ({
      raining: false,
      condition: 'snow' as const,
      weather_code: 73,
      temperature: -1,
    }))
    sessionStorage.clear()
    expect(await fetchMascotWeather(wFetch)).toEqual({
      raining: false,
      condition: 'snow',
      weather_code: 73,
      temperature: -1,
    })

    expect(hoverHintReaction('shion', 'search')?.key).toBe('mascot.dialogue.shion.hoverSearch')
    expect(copyReaction('shiori')?.key).toMatch(/^mascot\.dialogue\.shiori\.copy[1-3]$/)
    expect(tabReturnReaction('shiori')?.key).toMatch(/^mascot\.dialogue\.shiori\.tabReturn[1-3]$/)
    expect(longSessionReaction('shiori')?.key).toMatch(
      /^mascot\.dialogue\.shiori\.longSession[1-2]$/,
    )
    expect(dozeReaction('shion')?.key).toMatch(/^mascot\.dialogue\.shion\.doze[1-2]$/)
    expect(wakeUpReaction('shiori')?.key).toMatch(/^mascot\.dialogue\.shiori\.wakeUp[1-3]$/)
    expect(wakeUpReaction('shiori')?.clip).toBe('wakeUp')

    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('has zero unused i18n keys in mascot zh-CN locale across app code and mascot JSON configs', async () => {
    const localeMod = await import('../i18n/locales/zh-CN/mascot')
    const leafKeys = [
      ...collectLocaleLeafKeys(localeMod.default as unknown as Record<string, unknown>),
    ]

    let corpus = ''
    function readTree(dir: string, matcher: RegExp) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) readTree(full, matcher)
        else if (matcher.test(entry.name)) corpus += `\n${fs.readFileSync(full, 'utf8')}`
      }
    }
    readTree(path.join(WEB_ROOT, 'app'), /\.(ts|vue)$/)
    readTree(MASCOT_PUBLIC_DIR, /\.json$/)

    const unused = leafKeys.filter(key => !corpus.includes(key))
    expect(unused).toEqual([])
  })

  it('keeps mascot dialogue free of fourth-wall mouse/UI terms', async () => {
    const localeMod = await import('../i18n/locales/zh-CN/mascot')
    const dialogue = localeMod.default.dialogue
    const allLines = [...Object.values(dialogue.shion), ...Object.values(dialogue.shiori)]
    const banned = [
      '站子',
      '鼠标',
      '光标',
      '指针',
      '页面缓存',
      '二次元立绘',
      '搜索框',
      '屏幕边缘',
      '别乱点',
      '点我嘴',
      '不准再点了',
      '对着屏幕上的我点',
    ]
    for (const line of allLines) {
      for (const word of banned) {
        expect(line, `Unexpected "${word}" in "${line}"`).not.toContain(word)
      }
    }
  })

  it('stays completely inactive when active ref is false (mobile viewport hiding)', async () => {
    vi.useFakeTimers()
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setMode('expanded')
    store.setCharacter('shion')

    const active = ref(false)
    const route = reactive({ path: '/', meta: { layout: 'default' } })
    const colorMode = reactive({ value: 'light' })
    const fetchWeather = vi.fn(async () => ({
      raining: true,
      condition: 'rain' as const,
      weather_code: 61,
      temperature: 16,
    }))
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useColorMode', () => colorMode)

    let ctx!: ReturnType<typeof useMascotContext>
    const Host = defineComponent({
      setup() {
        ctx = useMascotContext({ active, fetchWeather })
        return () => null
      },
    })
    const wrapper = mount(Host)

    ctx.greetOnce()
    window.dispatchEvent(new Event('copy'))
    await vi.advanceTimersByTimeAsync(IDLE_DOZE_MS + RAIN_TRIGGER_DELAY_MS + 2000)

    expect(store.speech).toBeNull()
    expect(store.isDozing).toBe(false)
    expect(fetchWeather).not.toHaveBeenCalled()

    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('persists and clamps bookmarkY ratio alongside dockSide', () => {
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setDockSide('right')
    store.setBookmarkY(0.35)
    expect(store.bookmarkY).toBe(0.35)

    store.setBookmarkY(0.01)
    expect(store.bookmarkY).toBe(0.12)
    store.setBookmarkY(0.99)
    expect(store.bookmarkY).toBe(0.88)

    setActivePinia(createPinia())
    const restored = useMascotStore()
    restored.load()
    expect(restored.dockSide).toBe('right')
    expect(restored.bookmarkY).toBe(0.88)
  })

  it('tracks continuous window-level dock drag and never sticks on pointercancel or blur', () => {
    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setDockSide('right')

    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 })

    const route = reactive({ path: '/', meta: { layout: 'default' } })
    const stageReady = ref(true)
    const stageWidth = ref(240)
    const dockedX = computed(() => (store.dockSide === 'right' ? 1124 : 12))
    vi.stubGlobal('useMascotStore', () => store)
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useCheckin', () => ({ open: vi.fn() }))
    vi.stubGlobal('useLocaleText', () => ({ t: (k: string) => k }))

    let actions!: ReturnType<typeof useMascotActions>
    const scope = effectScope()
    scope.run(() => {
      actions = useMascotActions(vi.fn(), vi.fn(), stageReady, { stageWidth, dockedX })
    })

    actions.onDockDown(new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 1100 }))
    expect(actions.draggingDock.value).toBe(true)
    expect(actions.dragPosX.value).toBe(1124)

    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 200 }))
    expect(actions.dragPosX.value).toBe(224)

    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: -300 }))
    expect(actions.dragPosX.value).toBe(8)

    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 200 }))
    expect(actions.draggingDock.value).toBe(false)
    expect(actions.dragPosX.value).toBeNull()
    expect(store.dockSide).toBe('left')

    actions.onDockDown(new PointerEvent('pointerdown', { button: 0, pointerId: 2, clientX: 260 }))
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientX: 1000 }))
    expect(actions.draggingDock.value).toBe(true)
    expect(actions.dragPosX.value).toBe(752)

    window.dispatchEvent(new Event('blur'))
    expect(actions.draggingDock.value).toBe(false)
    expect(actions.dragPosX.value).toBeNull()
    expect(store.dockSide).toBe('left')

    actions.onDockDown(new PointerEvent('pointerdown', { button: 0, pointerId: 3, clientX: 260 }))
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 3, clientX: 900 }))
    window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 3 }))
    expect(actions.draggingDock.value).toBe(false)
    expect(actions.dragPosX.value).toBeNull()
    expect(store.dockSide).toBe('left')

    scope.stop()
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
    vi.unstubAllGlobals()
  })

  it('resolves spatial touch side cleanly and keeps models free of starfish arms and angry-mouth LipSync clobber', async () => {
    const side = createSideResolver()

    side.record(350, 864, 'cheek', 1000)
    expect(side.consume(1020)).toBe('left')
    side.record(514, 864, 'cheek', 2000)
    expect(side.consume(2020)).toBe('right')

    side.record(514, 864, 'cheek', 3000)
    expect(side.consume(3020)).toBe('auto')

    side.record(432, 864, 'chest', 4000)
    expect(side.consume(4020)).toBe('auto')
    side.record(350, 864, 'head', 4500)
    expect(side.consume(7000)).toBe('auto')

    const { models } = await loadDiskMascotAssets()
    for (const [charId, spec] of Object.entries(models)) {
      const charDir = path.join(MASCOT_PUBLIC_DIR, charId)

      for (const meshId of ['mouth_angry_open', 'mouth_shock']) {
        const mesh = spec.meshes.find(m => m.id === meshId)
        expect(mesh, `${charId} missing ${meshId}`).toBeDefined()
        expect(
          mesh?.opacityAxes,
          `${charId}/${meshId} must not be hidden by ParamMouthOpenY`,
        ).toBeUndefined()
        expect(mesh?.parentDeformerId).toBe('DefMouthExprOpen')
      }
      for (const exprRef of spec.expressions ?? []) {
        const po = exprRef.spec?.partOpacities
        if (po && (po.mouth_angry_open === 1 || po.mouth_shock === 1)) {
          expect(po.mouth_cavity, `${charId}/${exprRef.id} must hide smiling mouth_cavity`).toBe(0)
          expect(
            po.mouth_lip_open,
            `${charId}/${exprRef.id} must hide smiling mouth_lip_open`,
          ).toBe(0)
        }
      }

      for (const ref of spec.motions ?? []) {
        if (ref.group === 'Idle' || ref.group === 'Doze') continue
        const doc = JSON.parse(
          fs.readFileSync(path.join(charDir, ref.file), 'utf8'),
        ) as CubismMotion3Json
        const clip = parseMotion3(doc, ref.id)
        expect(clip.duration, `${charId}/${ref.id} too short`).toBeGreaterThanOrEqual(2.0)
        expect(ref.fadeIn ?? 0, `${charId}/${ref.id} fadeIn too abrupt`).toBeGreaterThanOrEqual(0.3)
        expect(ref.fadeOut ?? 0, `${charId}/${ref.id} fadeOut too abrupt`).toBeGreaterThanOrEqual(
          0.5,
        )
        for (const track of clip.tracks) {
          if (track.target !== 'Parameter') continue
          let prev = sampleSegments(track.segments, 0)
          for (let t = 0.04; t <= clip.duration; t += 0.04) {
            const cur = sampleSegments(track.segments, t)
            const vel = Math.abs(cur - prev) / 0.04
            expect(
              vel,
              `${charId}/${ref.id} ${track.id} velocity ${vel.toFixed(1)}/s at ${t.toFixed(2)}s exceeds smooth bound`,
            ).toBeLessThanOrEqual(95)
            prev = cur
          }
        }
        const usesArmPoseLayer = clip.tracks.some(
          t => t.target === 'PartOpacity' && t.id.startsWith('arm_pose_'),
        )
        if (!usesArmPoseLayer) {
          for (const armParam of ['ParamArmL', 'ParamArmR']) {
            const track = clip.tracks.find(t => t.target === 'Parameter' && t.id === armParam)
            if (!track) continue
            let maxVal = -Infinity
            for (let t = 0; t <= clip.duration; t += 0.02) {
              maxVal = Math.max(maxVal, sampleSegments(track.segments, t))
            }
            expect(
              maxVal,
              `${charId}/${ref.id} ${armParam} peak ${maxVal.toFixed(1)} exceeds natural hang bound`,
            ).toBeLessThanOrEqual(8)
          }
        }
        if (ref.mirrorable !== false) {
          expect(clip.defaultSide, `${charId}/${ref.id} should infer defaultSide`).toMatch(
            /^(left|right)$/,
          )
        }
      }
    }
  })

  it('validates multi-outfit Schema v4 variants, shared base/hair volumes, and outfit persistence', async () => {
    const localeMod = await import('../i18n/locales/zh-CN/mascot')
    const localeKeys = collectLocaleLeafKeys(
      localeMod.default as unknown as Record<string, unknown>,
    )

    const entriesWithOutfits = DISK_ASSETS.manifest.entries.filter(
      entry => (entry.outfits?.length ?? 0) > 1,
    )
    expect(entriesWithOutfits.length).toBeGreaterThanOrEqual(1)

    for (const entry of entriesWithOutfits) {
      const profile = DISK_ASSETS.profiles[entry.id]!
      const baseModel = DISK_ASSETS.models[entry.id]!
      const baseTextures = baseModel.textures.map(t => t.src)

      for (const outfit of entry.outfits ?? []) {
        expect(localeKeys.has(outfit.labelKey), `Missing locale key ${outfit.labelKey}`).toBe(true)
        if (outfit.previewUrl) {
          const previewDisk = path.join(WEB_ROOT, 'public', outfit.previewUrl)
          expect(fs.existsSync(previewDisk), `Missing outfit preview ${previewDisk}`).toBe(true)
        }
        const diskModelPath = path.join(WEB_ROOT, 'public', outfit.modelUrl)
        expect(fs.existsSync(diskModelPath), `Missing outfit model ${diskModelPath}`).toBe(true)

        const raw = JSON.parse(fs.readFileSync(diskModelPath, 'utf8')) as
          Live2DModelSpec | Live2DModelManifest
        const spec = await resolveModelSpec(raw, async relFile => {
          const resolvedUrl = resolveRelativeUrl(outfit.modelUrl, relFile)
          const subPath = path.join(WEB_ROOT, 'public', resolvedUrl)
          expect(fs.existsSync(subPath), `Missing outfit sub-file ${subPath}`).toBe(true)
          return JSON.parse(fs.readFileSync(subPath, 'utf8'))
        })
        const check = validateModelSpec(spec)
        expect(check.issues, `Outfit ${entry.id}:${outfit.id} issues`).toEqual([])
        expect(check.valid).toBe(true)

        expect(spec.textures.length).toBe(3)
        expect(spec.textures[0]?.src).toBe(baseTextures[0])
        expect(spec.textures[1]?.src).toBe(baseTextures[1])
        for (const tex of spec.textures) {
          const texDisk = path.join(
            WEB_ROOT,
            'public',
            resolveRelativeUrl(outfit.modelUrl, tex.src),
          )
          expect(fs.existsSync(texDisk), `Missing outfit texture ${texDisk}`).toBe(true)
        }

        const partIds = new Set(spec.parts.map(p => p.id))
        for (const prop of profile.props) {
          expect(partIds.has(prop.id), `Outfit ${outfit.id} missing prop part ${prop.id}`).toBe(
            true,
          )
        }

        const hitNames = new Set((spec.hitAreas ?? []).map(h => h.name))
        for (const zoneKey of Object.keys(profile.zones)) {
          expect(hitNames.has(zoneKey), `Outfit ${outfit.id} missing hitArea ${zoneKey}`).toBe(true)
        }

        if (outfit.id === 'neko_maid') {
          expect(spec.textures[2]?.src).toBe('atlas-outfit-neko-maid.png')
          const physIds = new Set((spec.physics?.PhysicsSettings ?? []).map(s => s.Id))
          for (const pid of [
            'neko_ear_r',
            'neko_ear_l',
            'choker_bell',
            'apron_sway',
            'neko_tail',
          ]) {
            expect(physIds.has(pid), `Missing neko_maid physics ${pid}`).toBe(true)
          }
          const earHit = (spec.hitAreas ?? []).find(h => h.name === 'ear')
          expect(earHit?.meshIds).toContain('neko_ear_R_outer')
          expect(earHit?.meshIds).toContain('neko_ear_L_outer')
        } else if (outfit.id === 'miko') {
          expect(spec.textures[2]?.src).toBe('atlas-outfit-miko.png')
          const physIds = new Set((spec.physics?.PhysicsSettings ?? []).map(s => s.Id))
          for (const pid of [
            'miko_bow_tail_r',
            'miko_bow_tail_l',
            'miko_hair_bell',
            'miko_chest_bell_r',
            'miko_chest_bell_l',
            'miko_obi_sway',
            'miko_tassel_r',
            'miko_tassel_l',
            'miko_sleeve_r',
            'miko_sleeve_l',
          ]) {
            expect(physIds.has(pid), `Missing miko physics ${pid}`).toBe(true)
          }
        }
      }
    }

    localStorage.clear()
    setActivePinia(createPinia())
    const store = useMascotStore()
    store.setCharacter('shion')
    expect(getOutfits('shion').map(o => o.id)).toEqual(['default', 'neko_maid'])
    expect(getDefaultOutfit('shion')).toBe('default')
    expect(store.currentOutfit).toBe('default')
    expect(resolveModelUrl('shion', store.currentOutfit)).toBe('/mascot/shion/model.json')

    const nextId = store.toggleOutfit()
    expect(nextId).toBe('neko_maid')
    expect(store.currentOutfit).toBe('neko_maid')
    expect(resolveModelUrl('shion', store.currentOutfit)).toBe('/mascot/shion/model-neko-maid.json')

    store.setOutfit('nonexistent_outfit')
    expect(store.currentOutfit).toBe('neko_maid')

    store.setCharacter('shiori')
    expect(getOutfits('shiori').map(o => o.id)).toEqual(['default', 'miko'])
    expect(getDefaultOutfit('shiori')).toBe('default')
    expect(store.currentOutfit).toBe('default')
    expect(resolveModelUrl('shiori', store.currentOutfit)).toBe('/mascot/shiori/model.json')
    expect(store.toggleOutfit()).toBe('miko')
    expect(store.currentOutfit).toBe('miko')
    expect(resolveModelUrl('shiori', store.currentOutfit)).toBe('/mascot/shiori/model-miko.json')

    setActivePinia(createPinia())
    const reloaded = useMascotStore()
    reloaded.load()
    expect(reloaded.getOutfit('shion')).toBe('neko_maid')
    expect(reloaded.getOutfit('shiori')).toBe('miko')

    localStorage.setItem(
      'hikari-mascot-v1',
      JSON.stringify({ character: 'shion', activeOutfits: { shion: 'stale_removed_id' } }),
    )
    setActivePinia(createPinia())
    const fallbackStore = useMascotStore()
    fallbackStore.load()
    expect(fallbackStore.getOutfit('shion')).toBe('default')
  })
})

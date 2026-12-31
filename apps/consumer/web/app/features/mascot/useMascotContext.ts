import type { Ref } from 'vue'
import { isFortuneDay } from '~/features/new-year/calendar'
import { siteNow } from '~/features/new-year/clock'
import { readFortune } from '~/features/new-year/fortune'
import { DEFAULT_EXPRESSION_ID, EXPRESSION_FALLBACK_HOLD_MS } from '~/stores/mascot'
import type { MascotWeatherCondition } from '~~/server/utils/mascot-weather'
import { type MascotCharacterId, onMascotEvent } from './bus'
import { getFortuneHost, getManifest, getProfile, loadManifest, loadProfile } from './config'
import {
  copyReaction,
  dozeReaction,
  eventReaction,
  greetingReaction,
  hoverHintReaction,
  longSessionReaction,
  routeReaction,
  tabReturnReaction,
  wakeUpReaction,
  weatherReaction,
  type MascotReaction,
} from './dialogue'
import {
  formatLocalDateKey,
  matchHoverHintTarget,
  resolveHolidayId,
  resolveWeatherTrigger,
  type MascotHoverHintId,
  type MascotWeatherSnapshot,
  type MascotWeatherTrigger,
} from './events'

const FOCUS_LAYOUTS = new Set(['reader', 'editor', 'creator'])
export const IDLE_DOZE_MS = 90_000
export const DOZE_ZZZ_INTERVAL_MS = 7_000
const ROUTE_SPEAK_COOLDOWN_MS = 45_000

export const WEATHER_CACHE_KEY = 'hikari-mascot-weather-v1'
export const WEATHER_CACHE_TTL_MS = 30 * 60_000
export const WEATHER_COOLDOWN_PREFIX = 'hikari-mascot-weather-at:'
export const RAIN_COOLDOWN_MS = 3 * 60 * 60_000
export const RAIN_TRIGGER_DELAY_MS = 1_800
export const HOLIDAY_GREET_DATE_KEY = 'hikari-mascot-holiday-date'

export const COPY_COOLDOWN_MS = 90_000
export const TAB_RETURN_THRESHOLD_MS = 3 * 60_000
export const TAB_RETURN_COOLDOWN_MS = 5 * 60_000
export const LONG_SESSION_THRESHOLD_MS = 45 * 60_000
export const LONG_SESSION_COOLDOWN_MS = 90 * 60_000
export const HOVER_HINT_DELAY_MS = 250
export const HOVER_HINT_COOLDOWN_MS = 60_000

let inflightWeatherPromise: Promise<MascotWeatherSnapshot | null> | null = null

export interface MascotThemeLighting {
  ambientTint: [number, number, number]
  brightness: number
  saturation: number
  rimColor: [number, number, number]
  rimStrength: number
}

export interface MascotContextOptions {
  active?: Ref<boolean>
  fetchRain?: () => Promise<boolean>
  fetchWeather?: () => Promise<Partial<MascotWeatherSnapshot> | null>
}

const VALID_CONDITIONS = new Set<MascotWeatherCondition>([
  'clear',
  'cloudy',
  'fog',
  'rain',
  'storm',
  'snow',
  'unknown',
])

function normalizeWeatherSnapshot(
  raw: Partial<MascotWeatherSnapshot> | null | undefined,
): MascotWeatherSnapshot {
  const raining = Boolean(raw?.raining)
  const condition =
    raw?.condition && VALID_CONDITIONS.has(raw.condition)
      ? raw.condition
      : raining
        ? 'rain'
        : 'unknown'
  const weather_code =
    typeof raw?.weather_code === 'number' && Number.isFinite(raw.weather_code)
      ? raw.weather_code
      : null
  const temperature =
    typeof raw?.temperature === 'number' && Number.isFinite(raw.temperature)
      ? raw.temperature
      : null
  return { raining, condition, weather_code, temperature }
}

function weatherCooldownKey(character: MascotCharacterId, trigger: MascotWeatherTrigger): string {
  return `${WEATHER_COOLDOWN_PREFIX}${character}:${trigger}`
}

export function isWeatherCooldownActive(
  character: MascotCharacterId,
  trigger: MascotWeatherTrigger,
  now = Date.now(),
): boolean {
  try {
    const raw = localStorage.getItem(weatherCooldownKey(character, trigger))
    if (!raw) return false
    const ts = Number(raw)
    return Number.isFinite(ts) && ts <= now && now - ts < RAIN_COOLDOWN_MS
  } catch {
    return false
  }
}

function markWeatherCooldown(
  character: MascotCharacterId,
  trigger: MascotWeatherTrigger,
  now = Date.now(),
): void {
  try {
    localStorage.setItem(weatherCooldownKey(character, trigger), String(now))
  } catch {
    return
  }
}

function readWeatherSessionCache(now = Date.now()): MascotWeatherSnapshot | null {
  try {
    const raw = sessionStorage.getItem(WEATHER_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as
      (Partial<MascotWeatherSnapshot> & { checkedAt?: unknown }) | null
    if (
      parsed &&
      typeof parsed.raining === 'boolean' &&
      typeof parsed.checkedAt === 'number' &&
      Number.isFinite(parsed.checkedAt) &&
      parsed.checkedAt <= now &&
      now - parsed.checkedAt < WEATHER_CACHE_TTL_MS
    ) {
      return normalizeWeatherSnapshot(parsed)
    }
    return null
  } catch {
    return null
  }
}

function writeWeatherSessionCache(snapshot: MascotWeatherSnapshot, now = Date.now()): void {
  try {
    sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ...snapshot, checkedAt: now }))
  } catch {
    return
  }
}

export async function fetchMascotWeather(
  fetcher?: () => Promise<Partial<MascotWeatherSnapshot> | null>,
): Promise<MascotWeatherSnapshot | null> {
  if (!import.meta.client && !fetcher) return null

  const cached = readWeatherSessionCache()
  if (cached !== null) return cached

  if (fetcher) {
    try {
      const payload = await fetcher()
      if (!payload) return null
      const snapshot = normalizeWeatherSnapshot(payload)
      writeWeatherSessionCache(snapshot)
      return snapshot
    } catch {
      return null
    }
  }

  if (inflightWeatherPromise) return inflightWeatherPromise

  inflightWeatherPromise = (async () => {
    try {
      const payload = await $fetch<Partial<MascotWeatherSnapshot>>('/api/mascot/weather')
      if (!payload) return null
      const snapshot = normalizeWeatherSnapshot(payload)
      writeWeatherSessionCache(snapshot)
      return snapshot
    } catch {
      return null
    } finally {
      inflightWeatherPromise = null
    }
  })()

  return inflightWeatherPromise
}

export async function fetchMascotRainStatus(
  fetcher?: () => Promise<{ raining?: boolean }>,
): Promise<boolean> {
  const snapshot = await fetchMascotWeather(fetcher ? async () => await fetcher() : undefined)
  return Boolean(snapshot?.raining)
}

function hasGreetedHolidayToday(date: Date): boolean {
  try {
    return localStorage.getItem(HOLIDAY_GREET_DATE_KEY) === formatLocalDateKey(date)
  } catch {
    return false
  }
}

export function markHolidayGreetedToday(date: Date): void {
  try {
    localStorage.setItem(HOLIDAY_GREET_DATE_KEY, formatLocalDateKey(date))
  } catch {
    return
  }
}

export function isFocusRoute(layout: unknown, path: string): boolean {
  if (typeof layout === 'string' && FOCUS_LAYOUTS.has(layout)) return true
  if (path.startsWith('/create')) return true
  if (path.includes('/read/') || path.endsWith('/read')) return true
  return false
}

export function startsCollapsed(layout: unknown, path: string): boolean {
  return isFocusRoute(layout, path) || /^\/space\/[^/]+\/?$/.test(path)
}

export function resolveLighting(isDark: boolean, isReader: boolean): MascotThemeLighting {
  if (isDark) {
    return {
      ambientTint: [0.88, 0.91, 1.0],
      brightness: 0.91,
      saturation: 0.96,
      rimColor: [0.46, 0.68, 0.96],
      rimStrength: 0.16,
    }
  }
  if (isReader) {
    return {
      ambientTint: [1.0, 0.97, 0.92],
      brightness: 0.98,
      saturation: 0.98,
      rimColor: [1.0, 0.92, 0.78],
      rimStrength: 0.08,
    }
  }
  return {
    ambientTint: [1.0, 1.0, 1.0],
    brightness: 1.0,
    saturation: 1.0,
    rimColor: [1.0, 1.0, 1.0],
    rimStrength: 0.0,
  }
}

export function useMascotContext(options?: MascotContextOptions) {
  const store = useMascotStore()
  const auth = useAuthStore()
  const route = useRoute()
  const colorMode = useColorMode()

  if (import.meta.client && !store.hydrated) {
    store.load()
  }

  const isDark = computed(() => colorMode.value === 'dark')
  const isReaderLayout = computed(() => route.meta.layout === 'reader')
  const lightingPreset = computed<'light' | 'dark' | 'reader'>(() =>
    isDark.value ? 'dark' : isReaderLayout.value ? 'reader' : 'light',
  )
  const lighting = computed(() => resolveLighting(isDark.value, isReaderLayout.value))

  let lastRouteSpeakAt = 0
  let lastVisitedPath = ''
  let lastActivityAt = Date.now()
  let lastZzzAt = 0
  let zzzPuffIndex = 0
  let greeted = false
  let weatherTimer: ReturnType<typeof setTimeout> | null = null
  let weatherCheckSeq = 0
  let lastCopyReactAt = 0
  let lastTabReturnAt = 0
  let hiddenAt = 0
  let activeSessionMs = 0
  let lastLongSessionAt = 0
  let lastHoverHintAt = 0
  let hoverHintTimer: ReturnType<typeof setTimeout> | null = null
  let pendingHoverHint: MascotHoverHintId | null = null

  async function ensureCharacterConfig(charId = store.character) {
    const manifest = getManifest() ?? (await loadManifest())
    if (manifest) store.syncManifest(manifest)
    const targetId = charId || store.character
    if (!targetId) return
    const profile = getProfile(targetId) ?? (await loadProfile(targetId))
    if (profile) {
      store.syncDefaultProps(
        profile.id,
        profile.props.filter(prop => prop.defaultVisible).map(prop => prop.id),
      )
    }
  }

  function applyReaction(reaction: MascotReaction | null, opts?: { forceSay?: boolean }) {
    if (!reaction) return
    if (reaction.switchTo && reaction.switchTo !== store.character) {
      store.setCharacter(reaction.switchTo)
    }
    store.setExpression(reaction.expression)
    if (reaction.clip) store.triggerClip(reaction.clip)
    if (reaction.fx) store.triggerFx(reaction.fx)
    if (reaction.tempProp) {
      store.flashProp(reaction.tempProp.id, reaction.tempProp.durationMs)
    }
    const spoke = store.say({
      key: reaction.key,
      params: reaction.params,
      action: reaction.action,
      force: opts?.forceSay,
    })
    if (!spoke && reaction.expression !== DEFAULT_EXPRESSION_ID) {
      store.scheduleExpressionReset(reaction.tempProp?.durationMs ?? EXPRESSION_FALLBACK_HOLD_MS)
    }
  }

  function clearWeatherTimer() {
    weatherCheckSeq += 1
    if (weatherTimer) {
      clearTimeout(weatherTimer)
      weatherTimer = null
    }
  }

  function clearHoverHintTimer() {
    pendingHoverHint = null
    if (hoverHintTimer) {
      clearTimeout(hoverHintTimer)
      hoverHintTimer = null
    }
  }

  function isContextActive(): boolean {
    return options?.active ? options.active.value : true
  }

  function canSpeakPassive(): boolean {
    return (
      isContextActive() &&
      store.displayMode === 'expanded' &&
      !store.isDozing &&
      store.speech === null &&
      !isFocusRoute(route.meta.layout, route.path)
    )
  }

  function canTriggerWeatherState(): boolean {
    return (
      isContextActive() &&
      store.displayMode === 'expanded' &&
      !store.isDozing &&
      store.speech === null
    )
  }

  function hasWeatherPool(character: MascotCharacterId, trigger: MascotWeatherTrigger): boolean {
    const pool = getProfile(character)?.weather[trigger]
    return Boolean(pool && pool.length > 0)
  }

  async function resolveWeatherSnapshot(): Promise<MascotWeatherSnapshot | null> {
    if (options?.fetchWeather) {
      try {
        const raw = await options.fetchWeather()
        return raw ? normalizeWeatherSnapshot(raw) : null
      } catch {
        return null
      }
    }
    if (options?.fetchRain) {
      try {
        const raining = await options.fetchRain()
        return {
          raining,
          condition: raining ? 'rain' : 'unknown',
          weather_code: null,
          temperature: null,
        }
      } catch {
        return null
      }
    }
    return fetchMascotWeather()
  }

  async function maybeTriggerWeatherReaction() {
    if (!import.meta.client && !options?.fetchWeather && !options?.fetchRain) return
    if (!canTriggerWeatherState() || weatherTimer) return

    const seq = ++weatherCheckSeq
    if (!getProfile(store.character)) {
      await ensureCharacterConfig(store.character)
    }
    if (seq !== weatherCheckSeq || !canTriggerWeatherState() || weatherTimer) return

    const snapshot = await resolveWeatherSnapshot()
    if (seq !== weatherCheckSeq || !snapshot || !canTriggerWeatherState() || weatherTimer) return

    const trigger = resolveWeatherTrigger(snapshot)
    if (
      !trigger ||
      !hasWeatherPool(store.character, trigger) ||
      isWeatherCooldownActive(store.character, trigger)
    ) {
      return
    }

    weatherTimer = setTimeout(() => {
      weatherTimer = null
      if (!canTriggerWeatherState()) return
      const currentTrigger = resolveWeatherTrigger(snapshot)
      if (
        !currentTrigger ||
        !hasWeatherPool(store.character, currentTrigger) ||
        isWeatherCooldownActive(store.character, currentTrigger)
      ) {
        return
      }
      markWeatherCooldown(store.character, currentTrigger)
      applyReaction(weatherReaction(store.character, currentTrigger))
    }, RAIN_TRIGGER_DELAY_MS)
  }

  function markActive() {
    lastActivityAt = Date.now()
    if (store.isDozing) {
      store.recordWake(lastActivityAt)
      store.isDozing = false
      lastZzzAt = 0
      applyReaction(wakeUpReaction(store.character))
    }
  }

  function syncRoute(path: string, layout: unknown) {
    const collapsed = startsCollapsed(layout, path)
    store.applyLayoutMode(collapsed)
    if (!path || path === lastVisitedPath) return
    const isInitialVisit = lastVisitedPath === ''
    lastVisitedPath = path
    const now = Date.now()
    if (isInitialVisit) {
      lastRouteSpeakAt = now
      return
    }
    if (!collapsed && now - lastRouteSpeakAt >= ROUTE_SPEAK_COOLDOWN_MS) {
      const reaction = routeReaction(store.character, path)
      if (reaction) {
        lastRouteSpeakAt = now
        applyReaction(reaction)
      }
    }
  }

  function greetOnce(nowDate = siteNow()) {
    if (!isContextActive() || greeted || store.displayMode !== 'expanded' || store.speech) return
    greeted = true
    const allowHoliday = !hasGreetedHolidayToday(nowDate)
    if (allowHoliday && resolveHolidayId(nowDate)) {
      markHolidayGreetedToday(nowDate)
    }
    const greeting = greetingReaction(store.character, nowDate, Boolean(auth.user), {
      allowHoliday,
    })
    const drawable = isFortuneDay(nowDate) && !readFortune(nowDate)
    applyReaction(
      greeting && drawable
        ? {
            ...greeting,
            action: { kind: 'fortune', labelKey: 'mascot.speech.actions.fortune' },
          }
        : greeting,
    )
  }

  function onCopy() {
    if (!canSpeakPassive()) return
    const now = Date.now()
    if (lastCopyReactAt > 0 && now - lastCopyReactAt < COPY_COOLDOWN_MS) return
    lastCopyReactAt = now
    lastActivityAt = now
    applyReaction(copyReaction(store.character))
  }

  function onVisibilityChange() {
    if (typeof document === 'undefined') return
    const now = Date.now()
    if (document.hidden) {
      hiddenAt = now
      clearHoverHintTimer()
      return
    }
    if (hiddenAt <= 0) return
    const elapsed = now - hiddenAt
    hiddenAt = 0
    if (store.isDozing) return
    lastActivityAt = now
    if (elapsed < TAB_RETURN_THRESHOLD_MS) return
    if (lastTabReturnAt > 0 && now - lastTabReturnAt < TAB_RETURN_COOLDOWN_MS) return
    if (!canSpeakPassive()) return
    lastTabReturnAt = now
    applyReaction(tabReturnReaction(store.character))
  }

  function onDocumentMouseOver(event: MouseEvent) {
    const target = event.target as Element | null
    if (!target || typeof target.closest !== 'function' || target.closest('[data-mascot-ui]')) {
      clearHoverHintTimer()
      return
    }
    if (!canSpeakPassive()) {
      clearHoverHintTimer()
      return
    }
    const hint = matchHoverHintTarget(target)
    if (!hint) {
      clearHoverHintTimer()
      return
    }
    if (pendingHoverHint === hint && hoverHintTimer) return

    clearHoverHintTimer()
    const now = Date.now()
    if (lastHoverHintAt > 0 && now - lastHoverHintAt < HOVER_HINT_COOLDOWN_MS) return

    pendingHoverHint = hint
    hoverHintTimer = setTimeout(() => {
      hoverHintTimer = null
      const activeHint = pendingHoverHint
      pendingHoverHint = null
      if (!activeHint || !canSpeakPassive()) return
      const firedAt = Date.now()
      if (lastHoverHintAt > 0 && firedAt - lastHoverHintAt < HOVER_HINT_COOLDOWN_MS) return
      lastHoverHintAt = firedAt
      applyReaction(hoverHintReaction(store.character, activeHint))
    }, HOVER_HINT_DELAY_MS)
  }

  watch(
    () => store.character,
    next => {
      if (next && !getProfile(next)) {
        void ensureCharacterConfig(next)
      }
    },
  )

  watch(
    [() => route.path, () => route.meta.layout],
    ([path, layout]) => {
      clearHoverHintTimer()
      syncRoute(path, layout)
    },
    { immediate: true },
  )

  watch(
    () =>
      [
        isContextActive(),
        store.character,
        store.displayMode,
        store.speech === null,
        store.isDozing,
      ] as const,
    ([active, , displayMode, speechClear, dozing]) => {
      if (!active || displayMode !== 'expanded' || dozing || !speechClear) {
        clearWeatherTimer()
        return
      }
      void maybeTriggerWeatherReaction()
    },
    { immediate: true },
  )

  const unsubscribers = [
    onMascotEvent('checkin:success', payload => {
      applyReaction(eventReaction(store.character, 'checkin:success', payload))
    }),
    onMascotEvent('lottery:win', payload => {
      applyReaction(eventReaction(store.character, 'lottery:win', payload))
    }),
    onMascotEvent('lottery:miss', payload => {
      applyReaction(eventReaction(store.character, 'lottery:miss', payload))
    }),
    onMascotEvent('nsfw:toggle', payload => {
      applyReaction(eventReaction(store.character, 'nsfw:toggle', payload))
    }),
    onMascotEvent('newYear:wish', payload => {
      applyReaction(eventReaction(store.character, 'newYear:wish', payload))
    }),
    onMascotEvent('fortune:miss', payload => {
      applyReaction(eventReaction(store.character, 'fortune:miss', payload))
    }),
    onMascotEvent('fortune:reveal', async payload => {
      const host = getFortuneHost()
      if (!host?.fortuneOutfit) return
      store.setCharacter(host.id)
      store.wearGuestOutfit(host.id, host.fortuneOutfit)
      await ensureCharacterConfig(host.id)
      applyReaction(eventReaction(host.id, 'fortune:reveal', payload))
    }),
    onMascotEvent('speak', payload => {
      if (payload.expression) store.setExpression(payload.expression)
      if (payload.clip) store.triggerClip(payload.clip)
      if (payload.fx) store.triggerFx(payload.fx)
      if (payload.tempProp) store.flashProp(payload.tempProp.id, payload.tempProp.durationMs)
      const spoke = store.say({
        key: payload.key,
        params: payload.params,
        action: payload.action,
      })
      if (!spoke && payload.expression && payload.expression !== DEFAULT_EXPRESSION_ID) {
        store.scheduleExpressionReset(payload.tempProp?.durationMs ?? EXPRESSION_FALLBACK_HOLD_MS)
      }
    }),
  ]

  useIntervalFn(() => {
    const now = Date.now()
    const isHidden = typeof document !== 'undefined' && document.hidden
    if (
      isContextActive() &&
      !isHidden &&
      store.displayMode === 'expanded' &&
      !store.isDozing &&
      !isFocusRoute(route.meta.layout, route.path)
    ) {
      activeSessionMs += 1000
      if (
        activeSessionMs >= LONG_SESSION_THRESHOLD_MS &&
        (lastLongSessionAt === 0 || now - lastLongSessionAt >= LONG_SESSION_COOLDOWN_MS) &&
        !store.speech
      ) {
        lastLongSessionAt = now
        activeSessionMs = 0
        applyReaction(longSessionReaction(store.character))
      }
    }

    if (isContextActive() && !isHidden && store.displayMode === 'expanded') {
      if (!store.isDozing && now - lastActivityAt >= IDLE_DOZE_MS) {
        store.resetExpression()
        store.isDozing = true
        lastZzzAt = now
        zzzPuffIndex = 0
        store.triggerFx('zzz', 4)
        const doze = dozeReaction(store.character)
        if (doze) store.say({ key: doze.key })
      } else if (store.isDozing && now - lastZzzAt >= DOZE_ZZZ_INTERVAL_MS) {
        lastZzzAt = now
        zzzPuffIndex += 1
        store.triggerFx('zzz', zzzPuffIndex % 2 === 0 ? 3 : 2)
      }
    }
  }, 1000)

  if (import.meta.client) {
    useEventListener(window, 'pointerdown', markActive, { passive: true })
    useEventListener(window, 'keydown', markActive, { passive: true })
    useEventListener(window, 'copy', onCopy, { passive: true })
    useEventListener(document, 'visibilitychange', onVisibilityChange, { passive: true })
    useEventListener(document, 'mouseover', onDocumentMouseOver, { passive: true })
  }

  onMounted(() => {
    if (!store.hydrated) store.load()
    void ensureCharacterConfig(store.character)
    syncRoute(route.path, route.meta.layout)
    void maybeTriggerWeatherReaction()
  })

  onScopeDispose(() => {
    clearWeatherTimer()
    clearHoverHintTimer()
    for (const off of unsubscribers) off()
  })

  return {
    isDark,
    lightingPreset,
    lighting,
    applyReaction,
    markActive,
    greetOnce,
  }
}

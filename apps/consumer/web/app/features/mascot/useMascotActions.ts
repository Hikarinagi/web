import type { Ref } from 'vue'
import type { MascotRandomEntry } from '~~/server/api/mascot/random-entry.get'
import { emitMascotEvent, type MascotHitZone, type MascotSpeechAction } from './bus'
import { getProfile, loadProfile } from './config'
import {
  entryKindLabelKey,
  randomEntryReaction,
  switchReaction,
  zoneReaction,
  type MascotReaction,
} from './dialogue'

const SPEECH_DISMISS_MS = 6500
export const MAX_SPEECH_HOLD_MS = 22_000
const SPEECH_UNHOVER_MIN_MS = 2200
const SPEECH_HOVER_RETRY_MS = 2000
const DOCK_EDGE_MARGIN_PX = 8
const DOCK_SWITCH_THRESHOLD_PX = 36

export function useMascotActions(
  applyReaction: (reaction: MascotReaction | null) => void,
  markActive: () => void,
  stageReady: Ref<boolean>,
  dockLayout?: { stageWidth: Ref<number>; dockedX: Ref<number> },
) {
  const store = useMascotStore()
  const auth = useAuthStore()
  const route = useRoute()
  const checkin = useCheckin()
  const { t } = useLocaleText()

  const dragPosX = ref<number | null>(null)
  const draggingDock = ref(false)
  const speechHover = ref(false)
  const revealedLength = ref(0)
  let dockPointerId = -1
  let dockStartClientX = 0
  let dockStartPosX = 0
  let speechShownAt = 0
  let initialDueAt = 0
  let dismissTimer: ReturnType<typeof setTimeout> | null = null

  const speechText = computed(() =>
    store.speech ? t(store.speech.key, store.speech.params ?? {}) : '',
  )

  function scheduleDismiss(delayMs: number) {
    if (dismissTimer) clearTimeout(dismissTimer)
    dismissTimer = setTimeout(
      () => {
        dismissTimer = null
        if (!speechHover.value || Date.now() - speechShownAt >= MAX_SPEECH_HOLD_MS) {
          store.clearSpeech()
        } else {
          scheduleDismiss(SPEECH_HOVER_RETRY_MS)
        }
      },
      Math.max(0, delayMs),
    )
  }

  function onSpeechDone() {
    revealedLength.value = speechText.value.length
    if (stageReady.value) {
      initialDueAt = Date.now() + SPEECH_DISMISS_MS
      scheduleDismiss(SPEECH_DISMISS_MS)
    }
  }

  watch(
    () => store.speech?.id,
    () => {
      if (dismissTimer) {
        clearTimeout(dismissTimer)
        dismissTimer = null
      }
      speechHover.value = false
      revealedLength.value = 0
      speechShownAt = Date.now()
      initialDueAt = 0
      if (!store.speech || !stageReady.value) return
      const holdMs = SPEECH_DISMISS_MS + speechText.value.length * 45
      initialDueAt = speechShownAt + holdMs
      scheduleDismiss(holdMs)
    },
  )

  watch(stageReady, ready => {
    if (!ready) {
      if (dismissTimer) {
        clearTimeout(dismissTimer)
        dismissTimer = null
      }
      return
    }
    if (store.speech) {
      speechShownAt = Date.now()
      const holdMs = SPEECH_DISMISS_MS + speechText.value.length * 45
      initialDueAt = speechShownAt + holdMs
      scheduleDismiss(holdMs)
    }
  })

  watch(speechHover, (hovering, prev) => {
    if (prev && !hovering && store.speech && stageReady.value) {
      const remaining = initialDueAt > 0 ? initialDueAt - Date.now() : SPEECH_UNHOVER_MIN_MS
      scheduleDismiss(Math.max(SPEECH_UNHOVER_MIN_MS, remaining))
    }
  })

  function onWindowDockMove(event: PointerEvent) {
    if (!draggingDock.value || event.pointerId !== dockPointerId) return
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
    const width = dockLayout?.stageWidth.value ?? 240
    const maxX = Math.max(DOCK_EDGE_MARGIN_PX, vw - width - DOCK_EDGE_MARGIN_PX)
    const next = dockStartPosX + (event.clientX - dockStartClientX)
    dragPosX.value = Math.min(maxX, Math.max(DOCK_EDGE_MARGIN_PX, Math.round(next)))
  }

  function onWindowDockUp(event: PointerEvent) {
    if (!draggingDock.value || event.pointerId !== dockPointerId) return
    finishDockDrag(false)
  }

  function onWindowDockCancel(event: PointerEvent) {
    if (!draggingDock.value || event.pointerId !== dockPointerId) return
    finishDockDrag(true)
  }

  function onWindowDockBlur() {
    if (!draggingDock.value) return
    finishDockDrag(true)
  }

  function detachDockListeners() {
    if (typeof window === 'undefined') return
    window.removeEventListener('pointermove', onWindowDockMove)
    window.removeEventListener('pointerup', onWindowDockUp)
    window.removeEventListener('pointercancel', onWindowDockCancel)
    window.removeEventListener('blur', onWindowDockBlur)
  }

  function finishDockDrag(canceled: boolean) {
    if (!draggingDock.value) return
    detachDockListeners()
    const finalX = dragPosX.value ?? dockStartPosX
    const moved = Math.abs(finalX - dockStartPosX)
    draggingDock.value = false
    dragPosX.value = null
    dockPointerId = -1

    if (!canceled && moved >= DOCK_SWITCH_THRESHOLD_PX && typeof window !== 'undefined') {
      const width = dockLayout?.stageWidth.value ?? 240
      const centerX = finalX + width / 2
      store.setDockSide(centerX < window.innerWidth / 2 ? 'left' : 'right')
    }
  }

  function onDockDown(event: PointerEvent) {
    if (event.button !== 0 || typeof window === 'undefined') return
    if (draggingDock.value) finishDockDrag(true)
    dockPointerId = event.pointerId
    dockStartClientX = event.clientX
    dockStartPosX = dockLayout?.dockedX.value ?? 0
    dragPosX.value = dockStartPosX
    draggingDock.value = true
    window.addEventListener('pointermove', onWindowDockMove, { passive: true })
    window.addEventListener('pointerup', onWindowDockUp)
    window.addEventListener('pointercancel', onWindowDockCancel)
    window.addEventListener('blur', onWindowDockBlur)
  }

  if (import.meta.client) {
    useEventListener(window, 'blur', () => {
      speechHover.value = false
    })
    useEventListener(
      document,
      'pointerleave',
      () => {
        speechHover.value = false
      },
      { passive: true },
    )
    useEventListener(document, 'visibilitychange', () => {
      if (document.hidden) {
        speechHover.value = false
        finishDockDrag(true)
      }
    })
  }

  onScopeDispose(() => {
    if (dismissTimer) clearTimeout(dismissTimer)
    finishDockDrag(true)
  })

  function onInteract(zone: MascotHitZone, streak: number) {
    if (store.isDozing || (store.lastWakeAt > 0 && Date.now() - store.lastWakeAt < 450)) {
      return
    }
    markActive()
    const reaction = zoneReaction(store.character, zone, { streak })
    applyReaction(reaction)
  }

  async function onSwitch() {
    markActive()
    const next = store.toggleCharacter()
    if (!next) return
    if (!getProfile(next)) {
      await loadProfile(next)
    }
    const profile = getProfile(next)
    if (profile) {
      store.syncDefaultProps(
        profile.id,
        profile.props.filter(prop => prop.defaultVisible).map(prop => prop.id),
      )
    }
    applyReaction(switchReaction(next))
  }

  const pickingEntry = ref(false)

  async function onRandomEntry() {
    if (pickingEntry.value) return
    pickingEntry.value = true
    markActive()
    try {
      const res = await $fetch<{ entry: MascotRandomEntry | null }>('/api/mascot/random-entry', {
        query: { exclude: route.path },
      })
      const entry = res?.entry ?? null
      const kindLabel = entry ? t(entryKindLabelKey(entry.kind)) : ''
      applyReaction(randomEntryReaction(store.character, entry, kindLabel))
    } catch {
      applyReaction(randomEntryReaction(store.character, null, ''))
    } finally {
      pickingEntry.value = false
    }
  }

  function onSpeechAction(action: MascotSpeechAction) {
    store.clearSpeech()
    if (action.kind === 'checkin') {
      if (auth.user) void checkin.open()
      return
    }
    if (action.kind === 'fortune') {
      emitMascotEvent('fortune:draw', {})
      return
    }
    if (action.kind === 'navigate' && action.to) {
      void navigateTo(action.to)
    }
  }

  return {
    speechText,
    speechHover,
    revealedLength,
    onSpeechDone,
    dragPosX,
    draggingDock,
    onDockDown,
    onInteract,
    onSwitch,
    onRandomEntry,
    pickingEntry,
    onSpeechAction,
  }
}

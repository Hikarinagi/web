import type { Ref } from 'vue'
import type { LightingPreset, Live2DRuntime, SpeakSession } from '@hikarinagi/live2d-core'
import { DEFAULT_EXPRESSION_ID } from '~/stores/mascot'
import { fetchModel, fetchModelMotions } from './assets'
import type { MascotCharacterId, MascotHitZone } from './bus'
import { getProfile, loadManifest, loadProfile } from './config'
import { createStageGestures } from './gestures'

type CoreModule = typeof import('@hikarinagi/live2d-core')

const SWAP_FADE_MS = 180
const DOZE_EXPRESSION_ID = 'doze'
const DOZE_MOTION_ID = 'doze'

function waitMs(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms)
  })
}

export interface MascotStageHooks {
  canvasRef: Ref<HTMLCanvasElement | null>
  active: () => boolean
  lighting: () => LightingPreset
  speechId: () => number
  speechText: () => string
  onInteract: (zone: MascotHitZone, streak: number) => void
  onSpeechProgress: (count: number) => void
  onSpeechComplete: () => void
}

export function useMascotStage(hooks: MascotStageHooks) {
  const store = useMascotStore()

  const loading = ref(true)
  const hasLoaded = ref(false)
  const switching = ref(false)
  const webglError = ref(false)
  const ready = computed(() => hasLoaded.value && !webglError.value)
  const overModel = ref(false)
  const hoverZone = ref<MascotHitZone | null>(null)
  const hoverDraggable = ref(false)
  const draggingPart = ref(false)

  let core: CoreModule | null = null
  let runtime: Live2DRuntime | null = null
  let streakTracker: InstanceType<CoreModule['HitAreaStreakTracker']> | null = null
  let speakSession: SpeakSession | null = null
  let loadSeq = 0
  let disposed = false

  const gestures = createStageGestures({
    getCore: () => core,
    getRuntime: () => runtime,
    getCanvas: () => hooks.canvasRef.value,
    getCharacter: () => store.character,
    isActive: hooks.active,
    isReady: () => hasLoaded.value && !loading.value && !switching.value,
    isDozing: () => store.isDozing,
    isGazeEnabled: () => store.gazeEnabled,
    getLastWakeAt: () => store.lastWakeAt,
    getClipSeq: () => store.pendingClip?.seq ?? 0,
    recordStreak: zone => streakTracker?.record(zone) ?? 1,
    onHoverChange: (over, zone, draggable) => {
      overModel.value = over
      hoverZone.value = zone
      hoverDraggable.value = draggable
    },
    onDragChange: dragging => {
      draggingPart.value = dragging
    },
    onInteract: hooks.onInteract,
  })

  function syncProps() {
    const controller = runtime?.controller
    const profile = getProfile(store.character)
    if (!controller || !profile) return
    const activeSet = new Set(store.effectiveProps)
    for (const prop of profile.props) {
      controller.setPartOpacity(prop.id, activeSet.has(prop.id) ? 1 : 0)
    }
  }

  function syncLighting() {
    runtime?.controller.setLighting(hooks.lighting())
  }

  function applyDozeState(drowsy: boolean) {
    const controller = runtime?.controller
    if (!controller || !core) return
    if (drowsy) {
      controller.setExpression(DOZE_EXPRESSION_ID, 0.85)
      controller.playMotion(DOZE_MOTION_ID, {
        priority: core.MOTION_PRIORITY.NORMAL,
        loop: true,
        fadeIn: 0.9,
      })
    } else {
      controller.setExpression(store.activeExpression, 0.4)
      controller.playMotion('wakeUp', {
        priority: core.MOTION_PRIORITY.FORCE,
        fadeIn: 0.25,
        side: 'auto',
      })
    }
  }

  function runSpeech() {
    speakSession?.stop()
    speakSession = null
    const text = hooks.speechText()
    if (!text) return
    if (webglError.value) {
      hooks.onSpeechComplete()
      return
    }
    const controller = runtime?.controller
    if (!controller || !hooks.active() || loading.value || !hasLoaded.value) return
    runtime?.notifyActivity(3)
    speakSession = controller.speakText(text, {
      onProgress: index => hooks.onSpeechProgress(index + 1),
      onComplete: () => hooks.onSpeechComplete(),
    })
  }

  async function loadCharacter(character: MascotCharacterId, outfitId = store.currentOutfit) {
    if (!runtime || !core || disposed || !character) return
    const seq = ++loadSeq
    const isSwap = runtime.controller.getModelSpec() !== null
    loading.value = true
    if (isSwap) {
      speakSession?.stop()
      speakSession = null
      switching.value = true
    }
    try {
      const [{ spec, modelUrl, baseUrl }, profile] = await Promise.all([
        fetchModel(character, core, outfitId),
        loadProfile(character),
        isSwap ? waitMs(SWAP_FADE_MS) : Promise.resolve(),
      ])
      if (disposed || seq !== loadSeq || !runtime) return

      if (profile) {
        store.syncDefaultProps(
          character,
          profile.props.filter(prop => prop.defaultVisible).map(prop => prop.id),
        )
      }

      const loadedMotions = await fetchModelMotions(spec, modelUrl)
      if (disposed || seq !== loadSeq || !runtime) return

      await runtime.loadModel(spec, baseUrl, {
        expressionId: store.isDozing ? DOZE_EXPRESSION_ID : store.activeExpression,
        crossfadeDuration: 0,
      })
      if (disposed || seq !== loadSeq || !runtime) return

      runtime.controller.clearMotions()
      for (const [entry, json] of loadedMotions) {
        runtime.controller.registerMotion3(entry.id, json, {
          ...(entry.group ? { group: entry.group } : {}),
          ...(entry.loop !== undefined ? { loop: entry.loop } : {}),
          ...(entry.fadeIn !== undefined ? { fadeIn: entry.fadeIn } : {}),
          ...(entry.fadeOut !== undefined ? { fadeOut: entry.fadeOut } : {}),
          ...(entry.mirrorable !== undefined ? { mirrorable: entry.mirrorable } : {}),
          ...(entry.defaultSide ? { defaultSide: entry.defaultSide } : {}),
        })
      }

      if (store.isDozing) {
        applyDozeState(true)
      } else {
        runtime.controller.playGroup('Idle', {
          priority: core.MOTION_PRIORITY.IDLE,
          fadeIn: 0,
        })
      }

      syncProps()
      syncLighting()
      runtime.controller.setGazeEnabled(store.gazeEnabled)
      runtime.controller.clearLookTarget()
      runtime.stepOnce(1 / 60)
      hasLoaded.value = true
      loading.value = false
      switching.value = false
      if (hooks.speechText()) runSpeech()
    } catch {
      if (!disposed && seq === loadSeq) {
        loading.value = false
        switching.value = false
        webglError.value = true
        if (hooks.speechText()) hooks.onSpeechComplete()
      }
    }
  }

  watch(
    () => [store.character, store.currentOutfit] as const,
    ([nextChar, nextOutfit]) => {
      if (nextChar) void loadCharacter(nextChar, nextOutfit)
    },
  )
  watch(
    () => store.activeExpression,
    next => {
      if (store.isDozing) return
      runtime?.notifyActivity(0.8)
      runtime?.controller.setExpression(next, next === DEFAULT_EXPRESSION_ID ? 0.42 : 0.3)
    },
  )
  watch(() => store.effectiveProps, syncProps, { deep: true })
  watch(hooks.lighting, syncLighting)
  watch(
    () => store.gazeEnabled,
    enabled => {
      runtime?.controller.setGazeEnabled(enabled)
      if (!enabled) runtime?.controller.clearLookTarget()
    },
  )
  watch(
    () => store.reducedFps,
    reduced => {
      runtime?.setMaxFps(reduced ? 30 : 60)
    },
  )
  watch(hooks.active, isActive => {
    if (!runtime) return
    if (isActive) {
      const canvas = hooks.canvasRef.value
      if (canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0) {
        runtime.renderer.resize(canvas.clientWidth, canvas.clientHeight)
      }
      runtime.resume()
      runtime.notifyActivity(0.8)
    } else {
      speakSession?.stop()
      runtime.pause()
    }
  })
  watch(
    () => store.isDozing,
    drowsy => {
      if (!runtime) return
      runtime.notifyActivity(2.4)
      applyDozeState(drowsy)
    },
  )
  watch(
    () => store.pendingFx,
    fx => {
      if (!fx || !runtime) return
      runtime.notifyActivity(1.8)
      const isZzz = fx.kind === 'zzz'
      runtime.controller.emitBurst({
        kind: fx.kind,
        count: fx.count,
        x: isZzz ? 0.62 : 0.5,
        y: isZzz ? 0.26 : 0.45,
      })
    },
  )
  watch(
    () => store.pendingClip,
    entry => {
      if (!entry || !runtime || !core) return
      runtime.notifyActivity(1.5)
      runtime.controller.playMotion(entry.clip, {
        priority: core.MOTION_PRIORITY.FORCE,
        side: gestures.consumeSide(),
      })
    },
  )
  watch(hooks.speechId, runSpeech)

  if (import.meta.client) {
    useEventListener(window, 'pointermove', gestures.onPointerMove, { passive: true })
    useEventListener(window, 'pointerup', gestures.onPointerUp, { passive: true })
    useEventListener(window, 'pointercancel', gestures.onPointerUp, { passive: true })
    useEventListener(window, 'pointerdown', gestures.onWindowTouch, { passive: true })
    useEventListener(
      document,
      'pointerleave',
      () => {
        runtime?.controller.clearLookTarget()
      },
      { passive: true },
    )
  }

  onMounted(async () => {
    const canvas = hooks.canvasRef.value
    if (!canvas) return
    try {
      const [coreMod, manifest] = await Promise.all([
        import('@hikarinagi/live2d-core'),
        loadManifest(),
      ])
      core = coreMod
      if (disposed) return
      if (manifest) store.syncManifest(manifest)
      streakTracker = new core.HitAreaStreakTracker(7000)
      runtime = new core.Live2DRuntime({
        canvas,
        activeFps: 60,
        idleFps: 30,
        maxFps: store.reducedFps ? 30 : 60,
        pauseWhenHidden: true,
        pauseWhenOffscreen: true,
        respectReducedMotion: true,
      })
      if (!runtime.renderer.isContextReady()) {
        webglError.value = true
        loading.value = false
        if (hooks.speechText()) hooks.onSpeechComplete()
        return
      }
      if (canvas.clientWidth > 0 && canvas.clientHeight > 0) {
        runtime.renderer.resize(canvas.clientWidth, canvas.clientHeight)
      }
      runtime.controller.setView({ zoom: 0.98, panX: 0, panY: -0.02 })
      if (store.character) {
        await loadCharacter(store.character)
      }
      if (disposed || !runtime || webglError.value) return
      runtime.start()
      if (!hooks.active()) runtime.pause()
    } catch {
      if (!disposed) {
        webglError.value = true
        loading.value = false
        if (hooks.speechText()) hooks.onSpeechComplete()
      }
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    speakSession?.stop()
    runtime?.dispose()
    runtime = null
  })

  return {
    loading,
    hasLoaded,
    switching,
    ready,
    webglError,
    overModel,
    hoverZone,
    hoverDraggable,
    draggingPart,
    onPointerDown: gestures.onPointerDown,
  }
}

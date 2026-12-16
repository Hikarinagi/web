<script setup lang="ts">
  import { Avatar as HinaAvatar, Card, Inline, Ripple, Tooltip } from '@hina-ui/vue'
  import { motion, type $Transition } from 'motion-v'
  import type { ComponentPublicInstance } from 'vue'
  import type { MascotCharacterId, MascotDockSide } from '~/features/mascot/bus'
  import { getEntry, getEntryMeta } from '~/features/mascot/config'
  import { TRANSITION, TRANSITION_FAST } from '~/lib/motion'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'MascotBookmarkTab' })

  const props = defineProps<{
    character: MascotCharacterId
    dockSide: MascotDockSide
    bookmarkY: number
  }>()

  const emit = defineEmits<{
    expand: []
    snap: [payload: { side: MascotDockSide; yRatio: number }]
  }>()

  const DRAG_THRESHOLD_PX = 5
  const TOP_SAFE_PX = 68
  const BOTTOM_SAFE_PX = 16
  const EDGE_MARGIN_PX = 8
  const DEFAULT_TAB_WIDTH = 52
  const DEFAULT_TAB_HEIGHT = 44

  const SNAP_SPRING: $Transition = {
    type: 'spring',
    stiffness: 400,
    damping: 30,
    mass: 0.78,
  }
  const INSTANT_DRAG: $Transition = { duration: 0 }

  const { t } = useLocaleText()
  const { width: viewportWidth, height: viewportHeight } = useWindowSize()

  const rootRef = useTemplateRef<ComponentPublicInstance | HTMLElement>('rootRef')
  const tabWidth = ref(DEFAULT_TAB_WIDTH)
  const tabHeight = ref(DEFAULT_TAB_HEIGHT)
  const hovered = ref(false)
  const dragging = ref(false)
  const suppressTooltip = ref(false)
  const dragPos = ref<{ x: number; y: number } | null>(null)

  let pointerActive = false
  let pointerId = -1
  let startClientX = 0
  let startClientY = 0
  let startPosX = 0
  let startPosY = 0
  let movedPastThreshold = false
  let suppressNextClick = false

  function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value))
  }

  function resolveRootEl(): HTMLElement | null {
    const raw = rootRef.value
    if (!raw) return null
    if (raw instanceof HTMLElement) return raw
    return raw.$el instanceof HTMLElement ? raw.$el : null
  }

  function measureBox() {
    const el = resolveRootEl()
    if (!el) return
    if (el.offsetWidth > 0) tabWidth.value = el.offsetWidth
    if (el.offsetHeight > 0) tabHeight.value = el.offsetHeight
  }

  onMounted(() => {
    measureBox()
  })

  const entry = computed(() => getEntry(props.character))
  const entryMeta = computed(() => getEntryMeta(entry.value))

  const characterName = computed(() =>
    entryMeta.value.nameKey ? t(entryMeta.value.nameKey) : props.character,
  )

  const avatarSrc = computed(() => entry.value?.avatarUrl ?? '')
  const tooltipSide = computed(() => (props.dockSide === 'right' ? 'left' : 'right'))
  const tooltipText = computed(() => t('mascot.bookmark.label', { name: characterName.value }))

  const dockedX = computed(() => {
    const vw = viewportWidth.value > 0 ? viewportWidth.value : 1280
    return props.dockSide === 'right' ? Math.max(0, vw - tabWidth.value) : 0
  })

  const dockedY = computed(() => {
    const vh = viewportHeight.value > 0 ? viewportHeight.value : 800
    const maxY = Math.max(TOP_SAFE_PX, vh - tabHeight.value - BOTTOM_SAFE_PX)
    return clamp(Math.round(vh * props.bookmarkY - tabHeight.value / 2), TOP_SAFE_PX, maxY)
  })

  const targetX = computed(() =>
    dragging.value && dragPos.value ? dragPos.value.x : dockedX.value,
  )
  const targetY = computed(() =>
    dragging.value && dragPos.value ? dragPos.value.y : dockedY.value,
  )

  const tabTransition = computed(() =>
    dragging.value
      ? INSTANT_DRAG
      : {
          opacity: TRANSITION,
          x: SNAP_SPRING,
          y: SNAP_SPRING,
          scale: TRANSITION_FAST,
        },
  )

  const cardClass = computed(() =>
    cn(
      'hikari-mascot-bookmark hn-state-layer pointer-events-auto h-11 hn-interactive touch-none border bg-surface/90 shadow-md backdrop-blur-md select-none',
      dragging.value
        ? 'cursor-grabbing rounded-full px-1 shadow-xl'
        : props.dockSide === 'right'
          ? 'cursor-grab rounded-l-full rounded-r-none border-r-0 ps-1.5 pe-2.5'
          : 'cursor-grab rounded-l-none rounded-r-full border-l-0 ps-2.5 pe-1.5',
    ),
  )

  function onWindowMove(event: PointerEvent) {
    if (!pointerActive || event.pointerId !== pointerId) return
    const dx = event.clientX - startClientX
    const dy = event.clientY - startClientY
    if (!movedPastThreshold && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      movedPastThreshold = true
      dragging.value = true
    }
    if (!movedPastThreshold) return

    const vw = viewportWidth.value > 0 ? viewportWidth.value : 1280
    const vh = viewportHeight.value > 0 ? viewportHeight.value : 800
    const minX = EDGE_MARGIN_PX
    const maxX = Math.max(minX, vw - tabWidth.value - EDGE_MARGIN_PX)
    const minY = TOP_SAFE_PX
    const maxY = Math.max(minY, vh - tabHeight.value - BOTTOM_SAFE_PX)

    dragPos.value = {
      x: clamp(Math.round(startPosX + dx), minX, maxX),
      y: clamp(Math.round(startPosY + dy), minY, maxY),
    }
  }

  function onWindowUp(event: PointerEvent) {
    if (!pointerActive || event.pointerId !== pointerId) return
    finishPointer(false)
  }

  function onWindowCancel(event: PointerEvent) {
    if (!pointerActive || event.pointerId !== pointerId) return
    finishPointer(true)
  }

  function onWindowBlur() {
    if (!pointerActive) return
    finishPointer(true)
  }

  function detachListeners() {
    if (typeof window === 'undefined') return
    window.removeEventListener('pointermove', onWindowMove)
    window.removeEventListener('pointerup', onWindowUp)
    window.removeEventListener('pointercancel', onWindowCancel)
    window.removeEventListener('blur', onWindowBlur)
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || typeof window === 'undefined') return
    if (pointerActive) finishPointer(true)
    measureBox()
    suppressTooltip.value = true
    pointerActive = true
    pointerId = event.pointerId
    movedPastThreshold = false
    startClientX = event.clientX
    startClientY = event.clientY
    startPosX = dockedX.value
    startPosY = dockedY.value
    window.addEventListener('pointermove', onWindowMove, { passive: true })
    window.addEventListener('pointerup', onWindowUp)
    window.addEventListener('pointercancel', onWindowCancel)
    window.addEventListener('blur', onWindowBlur)
  }

  function finishPointer(canceled: boolean) {
    if (!pointerActive) return
    detachListeners()

    const wasDrag = movedPastThreshold
    const finalPos = dragPos.value
    pointerActive = false
    pointerId = -1
    movedPastThreshold = false
    dragging.value = false
    dragPos.value = null

    if (canceled) {
      suppressTooltip.value = false
      return
    }

    if (wasDrag && finalPos) {
      suppressNextClick = true
      const vw = viewportWidth.value > 0 ? viewportWidth.value : 1280
      const vh = viewportHeight.value > 0 ? viewportHeight.value : 800
      const centerX = finalPos.x + tabWidth.value / 2
      const centerY = finalPos.y + tabHeight.value / 2
      const side: MascotDockSide = centerX < vw / 2 ? 'left' : 'right'
      const yRatio = clamp(centerY / vh, 0.12, 0.88)
      emit('snap', { side, yRatio })
      suppressTooltip.value = false
      return
    }

    suppressNextClick = true
    void triggerExpand()
  }

  async function triggerExpand() {
    suppressTooltip.value = true
    await nextTick()
    emit('expand')
  }

  function onClick() {
    if (suppressNextClick) {
      suppressNextClick = false
      return
    }
    void triggerExpand()
  }

  onBeforeUnmount(() => {
    detachListeners()
  })
</script>

<template>
  <motion.div
    ref="rootRef"
    data-mascot-ui="true"
    class="pointer-events-none fixed top-0 left-0 z-40"
    :initial="{ opacity: 0, x: dockedX, y: dockedY }"
    :animate="{ opacity: 1, x: targetX, y: targetY, scale: dragging ? 1.04 : 1 }"
    :exit="{ opacity: 0, x: targetX, y: targetY }"
    :transition="tabTransition"
  >
    <Tooltip :content="tooltipText" :side="tooltipSide" :disabled="suppressTooltip || dragging">
      <Card
        as="button"
        type="button"
        :padded="false"
        :data-character="character"
        :data-dock="dockSide"
        :data-dragging="dragging ? 'true' : undefined"
        :data-hovered="hovered ? 'true' : undefined"
        :aria-label="t('mascot.bookmark.label', { name: characterName })"
        :class="cardClass"
        @pointerenter="hovered = true"
        @pointerleave="hovered = false"
        @pointerdown="onPointerDown"
        @click="onClick"
      >
        <Ripple />
        <Inline gap="xs" align="center" :wrap="false" class="h-full">
          <HinaAvatar
            :src="avatarSrc"
            :alt="characterName"
            :name="characterName"
            class="size-8 shrink-0"
          />
        </Inline>
      </Card>
    </Tooltip>
  </motion.div>
</template>

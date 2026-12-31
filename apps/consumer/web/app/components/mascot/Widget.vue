<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import { AnimatePresence, motion, type $Transition } from 'motion-v'
  import type { ComponentPublicInstance } from 'vue'
  import type { MascotDockSide } from '~/features/mascot/bus'
  import { getEntry } from '~/features/mascot/config'
  import { eventPoolReaction } from '~/features/mascot/dialogue'
  import { useMascotActions } from '~/features/mascot/useMascotActions'
  import { markHolidayGreetedToday, useMascotContext } from '~/features/mascot/useMascotContext'
  import { useMascotHover } from '~/features/mascot/useMascotHover'
  import { useStageLayout } from '~/features/mascot/useStageLayout'
  import { siteNow } from '~/features/new-year/clock'
  import { useCountdown } from '~/features/new-year/composables/useCountdown'
  import { TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'MascotWidget' })

  const GREET_DELAY_MS = 220

  const STAGE_SPRING: $Transition = {
    type: 'spring',
    stiffness: 360,
    damping: 32,
    mass: 0.82,
  }
  const INSTANT_DRAG: $Transition = { duration: 0 }

  const store = useMascotStore()
  const { width: viewportWidth } = useWindowSize()
  const isMobile = computed(() => viewportWidth.value > 0 && viewportWidth.value < 768)
  const isDesktop = computed(() => !isMobile.value)
  const { lightingPreset, applyReaction, markActive, greetOnce } = useMascotContext({
    active: isDesktop,
  })

  const stageBoxRef = useTemplateRef<ComponentPublicInstance>('stageBoxRef')
  const railRef = useTemplateRef<ComponentPublicInstance>('railRef')
  const hasExpanded = ref(false)
  const stageReady = ref(false)
  const popoverOpen = ref(false)
  let greetScheduled = false
  let greetTimer: ReturnType<typeof setTimeout> | null = null

  const {
    stageWidth,
    dockedX,
    stageBoxStyle,
    stagePreviewStyle,
    railWrapStyle,
    scalePreview,
    onScalePreview,
  } = useStageLayout(viewportWidth)

  const {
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
  } = useMascotActions(applyReaction, markActive, stageReady, { stageWidth, dockedX })

  const isExpanded = computed(() => isDesktop.value && store.displayMode === 'expanded')
  const isBookmark = computed(
    () => isDesktop.value && store.displayMode === 'bookmark' && Boolean(getEntry(store.character)),
  )

  const { seconds, year } = useCountdown({
    visible: () => isExpanded.value && stageReady.value,
    onNotice() {
      markActive()
      applyReaction(eventPoolReaction(store.character, 'countdownNotice'))
    },
    onNewYear(next) {
      markHolidayGreetedToday(siteNow())
      applyReaction(
        eventPoolReaction(store.character, 'countdownEnd', undefined, { params: { year: next } }),
      )
    },
  })
  const speaking = computed(() => isExpanded.value && stageReady.value && seconds.value === null)

  const { hovered } = useMascotHover({
    stageRef: stageBoxRef,
    railRef,
    active: () => isExpanded.value && stageReady.value,
    locked: () => popoverOpen.value || draggingDock.value,
  })

  const showControls = computed(
    () =>
      isExpanded.value &&
      stageReady.value &&
      (hovered.value || popoverOpen.value || draggingDock.value),
  )

  const targetX = computed(() =>
    draggingDock.value && dragPosX.value !== null ? dragPosX.value : dockedX.value,
  )

  const railOffsetX = computed(() => (store.dockSide === 'left' ? -6 : 6))

  const stageTransition = computed(() =>
    draggingDock.value || scalePreview.value !== null
      ? INSTANT_DRAG
      : {
          opacity: TRANSITION,
          x: STAGE_SPRING,
        },
  )

  function onBookmarkSnap(payload: { side: MascotDockSide; yRatio: number }) {
    store.setDockSide(payload.side)
    store.setBookmarkY(payload.yRatio)
  }

  watch(
    [() => store.displayMode, isDesktop],
    ([next, desktop]) => {
      if (desktop && next === 'expanded') hasExpanded.value = true
      if (!desktop || next === 'hidden') {
        hasExpanded.value = false
        stageReady.value = false
      }
      if (!desktop || next !== 'expanded') {
        popoverOpen.value = false
      }
    },
    { immediate: true },
  )

  watch(
    [stageReady, isExpanded],
    ([ready, expanded]) => {
      if (!ready || !expanded || greetScheduled) return
      greetScheduled = true
      greetTimer = setTimeout(() => {
        greetTimer = null
        greetOnce()
      }, GREET_DELAY_MS)
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    if (greetTimer) clearTimeout(greetTimer)
  })
</script>

<template>
  <Teleport to="body">
    <motion.div
      v-if="isDesktop && hasExpanded && store.displayMode !== 'hidden'"
      data-mascot-ui="true"
      class="pointer-events-none fixed bottom-0 left-0 z-40 select-none"
      :class="!isExpanded ? '[&_canvas]:pointer-events-none!' : undefined"
      :aria-hidden="!isExpanded"
      :inert="!isExpanded || undefined"
      :initial="{ opacity: 0, x: targetX }"
      :animate="{ opacity: isExpanded ? 1 : 0, x: targetX }"
      :transition="stageTransition"
    >
      <Stack ref="stageBoxRef" gap="none" class="relative" :style="stageBoxStyle">
        <Stack
          gap="none"
          class="pointer-events-none absolute bottom-full mb-2 w-72"
          :class="store.dockSide === 'right' ? 'right-0' : 'left-0'"
        >
          <MascotCountdownBubble
            :character="store.character"
            :seconds="seconds"
            :year="year"
            :dock-side="store.dockSide"
          />
          <AnimatePresence>
            <MascotSpeechBubble
              v-if="store.speech && speaking && revealedLength > 0"
              :speech="store.speech"
              :full-text="speechText"
              :revealed-length="revealedLength"
              :dock-side="store.dockSide"
              @hover-change="speechHover = $event"
              @close="store.clearSpeech()"
              @action="onSpeechAction"
            />
          </AnimatePresence>
        </Stack>

        <MascotStage
          :style="stagePreviewStyle"
          :active="isExpanded"
          :lighting="lightingPreset"
          :speech-id="store.speech?.id ?? 0"
          :speech-text="speechText"
          @interact="onInteract"
          @speech-progress="revealedLength = $event"
          @speech-complete="onSpeechDone"
          @ready-change="stageReady = $event"
        />

        <motion.div
          class="absolute"
          :style="railWrapStyle"
          :initial="false"
          :animate="{ opacity: showControls ? 1 : 0, x: showControls ? 0 : railOffsetX }"
          :transition="TRANSITION"
          :class="showControls ? 'pointer-events-auto' : 'pointer-events-none'"
          :aria-hidden="!showControls"
          :inert="!showControls || undefined"
        >
          <Stack ref="railRef" gap="none">
            <MascotControlsBar
              :visible="showControls"
              :picking-entry="pickingEntry"
              @switch="onSwitch"
              @random-entry="onRandomEntry"
              @minimize="store.setMode('bookmark')"
              @popover-change="popoverOpen = $event"
              @dock-down="onDockDown"
              @scale-preview="onScalePreview"
            />
          </Stack>
        </motion.div>
        <NewYearFortune :visible="isExpanded" />
      </Stack>
    </motion.div>

    <AnimatePresence>
      <MascotBookmarkTab
        v-if="isBookmark"
        key="mascot-bookmark"
        :character="store.character"
        :dock-side="store.dockSide"
        :bookmark-y="store.bookmarkY"
        @expand="store.restore()"
        @snap="onBookmarkSnap"
      />
    </AnimatePresence>
  </Teleport>
</template>

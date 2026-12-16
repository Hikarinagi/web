<script setup lang="ts">
  import { Center, Spinner, Stack, Text } from '@hina-ui/vue'
  import type { MascotHitZone } from '~/features/mascot/bus'
  import { getEntry, getEntryMeta } from '~/features/mascot/config'
  import { useMascotStage } from '~/features/mascot/useMascotStage'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'MascotStage' })

  const SPINNER_DELAY_MS = 250

  const props = defineProps<{
    active: boolean
    lighting: 'light' | 'dark' | 'reader'
    speechId: number
    speechText: string
  }>()

  const emit = defineEmits<{
    interact: [zone: MascotHitZone, streak: number]
    speechProgress: [count: number]
    speechComplete: []
    readyChange: [ready: boolean]
  }>()

  const store = useMascotStore()
  const { t } = useLocaleText()
  const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')

  const {
    hasLoaded,
    switching,
    ready,
    webglError,
    overModel,
    hoverDraggable,
    draggingPart,
    onPointerDown,
  } = useMascotStage({
    canvasRef,
    active: () => props.active,
    lighting: () => props.lighting,
    speechId: () => props.speechId,
    speechText: () => props.speechText,
    onInteract: (zone, streak) => emit('interact', zone, streak),
    onSpeechProgress: count => emit('speechProgress', count),
    onSpeechComplete: () => emit('speechComplete'),
  })

  const showSpinner = ref(false)
  let spinnerTimer: ReturnType<typeof setTimeout> | null = null

  function clearSpinnerTimer() {
    if (spinnerTimer) {
      clearTimeout(spinnerTimer)
      spinnerTimer = null
    }
  }

  watch(
    ready,
    val => {
      emit('readyChange', val)
    },
    { immediate: true },
  )

  watch(
    [switching, webglError],
    ([isSwitching, hasError]) => {
      if (isSwitching && !hasError) {
        if (!spinnerTimer && !showSpinner.value) {
          spinnerTimer = setTimeout(() => {
            spinnerTimer = null
            if (switching.value && !webglError.value) showSpinner.value = true
          }, SPINNER_DELAY_MS)
        }
        return
      }
      clearSpinnerTimer()
      showSpinner.value = false
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    clearSpinnerTimer()
    emit('readyChange', false)
  })

  const characterName = computed(() => {
    const key = getEntryMeta(getEntry(store.character)).nameKey
    return key ? t(key) : store.character
  })

  const canvasVisible = computed(() => hasLoaded.value && !switching.value)

  const canvasClass = computed(() =>
    cn(
      'block size-full touch-none transition-opacity duration-200',
      canvasVisible.value ? 'opacity-100' : 'opacity-0',
      overModel.value || draggingPart.value ? 'pointer-events-auto' : 'pointer-events-none',
      draggingPart.value
        ? 'cursor-grabbing'
        : hoverDraggable.value
          ? 'cursor-grab'
          : overModel.value
            ? 'cursor-pointer'
            : undefined,
    ),
  )
</script>

<template>
  <Stack
    gap="none"
    class="pointer-events-none relative size-full"
    :aria-label="t('mascot.stage.regionLabel', { name: characterName })"
  >
    <canvas ref="canvasRef" :class="canvasClass" @pointerdown="onPointerDown" />

    <Center v-if="showSpinner" class="pointer-events-none absolute inset-0">
      <Spinner />
    </Center>

    <Center v-else-if="webglError" class="pointer-events-none absolute inset-0">
      <Text size="xs" tone="muted" class="rounded-lg bg-surface/85 px-2.5 py-1">
        {{ t('mascot.stage.fallbackHint') }}
      </Text>
    </Center>
  </Stack>
</template>

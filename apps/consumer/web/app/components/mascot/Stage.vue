<script setup lang="ts">
  import { Center, Spinner, Stack, Text } from '@hina-ui/vue'
  import type { MascotHitZone } from '~/features/mascot/bus'
  import { getEntry, getEntryMeta } from '~/features/mascot/config'
  import { useMascotStage } from '~/features/mascot/useMascotStage'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'MascotStage' })

  const LOADING_PILL_DELAY_MS = 250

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
    loading,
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

  const showLoadingPill = ref(false)
  let pillTimer: ReturnType<typeof setTimeout> | null = null

  function clearPillTimer() {
    if (pillTimer) {
      clearTimeout(pillTimer)
      pillTimer = null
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
    [loading, hasLoaded, webglError],
    ([isLoading, loaded, hasError]) => {
      if (!loaded && isLoading && !hasError) {
        if (!pillTimer && !showLoadingPill.value) {
          pillTimer = setTimeout(() => {
            pillTimer = null
            if (!hasLoaded.value && loading.value && !webglError.value) {
              showLoadingPill.value = true
            }
          }, LOADING_PILL_DELAY_MS)
        }
        return
      }
      clearPillTimer()
      showLoadingPill.value = false
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    clearPillTimer()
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

    <Center
      v-if="showLoadingPill && !hasLoaded && loading && !webglError"
      class="pointer-events-none absolute inset-0"
    >
      <Stack gap="xs" align="center" class="rounded-xl bg-surface/80 px-3 py-2 backdrop-blur-sm">
        <Spinner size="sm" />
        <Text size="xs" tone="muted">
          {{ t('mascot.stage.loading', { name: characterName }) }}
        </Text>
      </Stack>
    </Center>

    <Center v-else-if="webglError" class="pointer-events-none absolute inset-0">
      <Text size="xs" tone="muted" class="rounded-lg bg-surface/85 px-2.5 py-1">
        {{ t('mascot.stage.fallbackHint') }}
      </Text>
    </Center>
  </Stack>
</template>

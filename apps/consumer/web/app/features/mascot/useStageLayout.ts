import type { Ref } from 'vue'

const BASE_STAGE_WIDTH = 240
const BASE_STAGE_HEIGHT = 320
const DOCK_LEFT_OFFSET_PX = 12
const DOCK_RIGHT_OFFSET_PX = 76

export function useStageLayout(viewportWidth: Ref<number>) {
  const store = useMascotStore()
  const scalePreview = ref<number | null>(null)

  const stageWidth = computed(() => Math.round(BASE_STAGE_WIDTH * store.scale))
  const stageHeight = computed(() => Math.round(BASE_STAGE_HEIGHT * store.scale))

  const dockedX = computed(() => {
    const vw = viewportWidth.value > 0 ? viewportWidth.value : 1280
    return store.dockSide === 'right'
      ? Math.max(DOCK_LEFT_OFFSET_PX, vw - stageWidth.value - DOCK_RIGHT_OFFSET_PX)
      : DOCK_LEFT_OFFSET_PX
  })

  const stageBoxStyle = computed(() => ({
    width: `${stageWidth.value}px`,
    height: `${stageHeight.value}px`,
  }))

  const stagePreviewStyle = computed(() =>
    scalePreview.value === null
      ? undefined
      : {
          transform: `scale(${scalePreview.value / store.scale})`,
          transformOrigin: store.dockSide === 'left' ? 'left bottom' : 'right bottom',
        },
  )

  const railWrapStyle = computed(() => ({
    bottom: '12px',
    left: store.dockSide === 'left' ? 'calc(100% + 4px)' : undefined,
    right: store.dockSide === 'right' ? 'calc(100% + 4px)' : undefined,
  }))

  function onScalePreview(value: number | null) {
    if (value !== null) scalePreview.value = value
    else void nextTick(() => (scalePreview.value = null))
  }

  return {
    stageWidth,
    dockedX,
    stageBoxStyle,
    stagePreviewStyle,
    railWrapStyle,
    scalePreview,
    onScalePreview,
  }
}

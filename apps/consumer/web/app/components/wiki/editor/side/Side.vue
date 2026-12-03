<script setup lang="ts">
  import { Center, LoadingOverlay, Stack } from '@hina-ui/vue'
  import { AnimatePresence, motion } from 'motion-v'
  import type { ComponentPublicInstance } from 'vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { useDeferredMount } from '~/features/wiki/composables/useDeferredMount'
  import { pickQuery } from '~/features/wiki/editor/route'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiEditorSide' })

  const side = inject(EDITOR_SIDE)!
  const pick = computed(() => side.pick.value)
  const primary = computed(() => side.stack.value[0] ?? null)
  const pushed = computed(() => (side.stack.value.length > 1 ? side.stack.value.at(-1)! : null))
  const secondary = computed(() =>
    primary.value === null
      ? null
      : pick.value
        ? `pick:${pickQuery(pick.value)}`
        : pushed.value === null
          ? null
          : `entry:${pushed.value}`,
  )
  const { t } = useLocaleText()
  const KEY = 'wiki-editor-side-split'
  const clamp = (value: number) => Math.min(0.8, Math.max(0.25, value))
  const ratio = ref(0.6)
  const resizing = ref(false)
  const root = useTemplateRef<ComponentPublicInstance>('root')
  let startY = 0
  let startRatio = 0
  onMounted(() => {
    try {
      const stored = Number(localStorage.getItem(KEY))
      if (stored) ratio.value = clamp(stored)
    } catch {
      return
    }
  })
  watch(ratio, value => {
    try {
      localStorage.setItem(KEY, String(value))
    } catch {
      return
    }
  })
  function begin(event: PointerEvent) {
    resizing.value = true
    startY = event.clientY
    startRatio = ratio.value
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  useEventListener('pointermove', (event: PointerEvent) => {
    const height = (root.value?.$el as HTMLElement | undefined)?.getBoundingClientRect().height
    if (resizing.value && height)
      ratio.value = clamp(startRatio + (startY - event.clientY) / height)
  })
  useEventListener('pointerup', () => (resizing.value = false))
  function nudge(event: KeyboardEvent) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    ratio.value = clamp(ratio.value + (event.key === 'ArrowUp' ? 0.05 : -0.05))
  }
  const transition = computed(() =>
    resizing.value ? { duration: 0 } : { duration: 0.24, ease: [0.2, 0, 0, 1] as const },
  )
  const { ready, loading, start } = useDeferredMount()
  watch(secondary, (next, previous) => void start(next !== null, previous ? 0 : 240))
  onMounted(() => void start(secondary.value !== null, 240))

  onKeyStroke('Escape', event => {
    if (primary.value === null || pick.value) return
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, [role="listbox"], [role="dialog"], [role="menu"]')) return
    if (pushed.value !== null) side.back()
    else side.close()
  })
</script>

<template>
  <WikiEditorSidePickView v-if="primary === null && pick" :pick="pick" />
  <Stack v-else-if="primary !== null" ref="root" gap="none" class="h-full min-h-0">
    <Stack gap="none" class="min-h-0 flex-1">
      <WikiEditorSidePage :id="primary" :key="primary" />
    </Stack>
    <AnimatePresence :initial="false">
      <motion.div
        v-if="secondary !== null"
        key="secondary"
        :initial="{ height: 0 }"
        :animate="{ height: `${ratio * 100}%` }"
        :exit="{ height: 0 }"
        :transition="transition"
        class="relative flex shrink-0 flex-col overflow-hidden border-t border-line bg-surface"
      >
        <Center
          role="separator"
          aria-orientation="horizontal"
          tabindex="0"
          :aria-label="t('wiki.frame.resizeSplit')"
          :aria-valuenow="Math.round(ratio * 100)"
          :class="
            cn(
              'h-3 shrink-0 cursor-row-resize touch-none hn-transition hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none',
              resizing && 'bg-accent-soft',
            )
          "
          @pointerdown="begin"
          @keydown="nudge"
        >
          <Stack gap="none" class="h-1 w-10 rounded-full bg-line-strong" />
        </Center>
        <AnimatePresence mode="wait" :initial="false">
          <motion.div
            :key="secondary"
            :initial="{ opacity: 0 }"
            :animate="{ opacity: 1 }"
            :exit="{ opacity: 0 }"
            :transition="{ duration: 0.12 }"
            class="flex min-h-0 flex-1 flex-col"
          >
            <template v-if="ready">
              <WikiEditorSidePickView v-if="pick" :pick="pick" />
              <WikiEditorSidePage v-else-if="pushed !== null" :id="pushed" secondary />
            </template>
          </motion.div>
        </AnimatePresence>
        <LoadingOverlay :visible="loading" :delay="0" />
      </motion.div>
    </AnimatePresence>
  </Stack>
</template>

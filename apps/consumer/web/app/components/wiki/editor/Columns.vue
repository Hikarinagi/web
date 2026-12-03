<script setup lang="ts">
  import { Drawer, Inline, LoadingOverlay, ScrollArea, Stack } from '@hina-ui/vue'
  import { AnimatePresence, motion } from 'motion-v'
  import { useDeferredMount } from '~/features/wiki/composables/useDeferredMount'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiEditorColumns' })

  const props = defineProps<{ open: boolean; contentKey: string; title: string; page: string }>()
  const parts = defineModel<boolean>('parts', { default: false })
  const { t } = useLocaleText()
  const host = useTemplateRef<HTMLElement>('host')
  const { width: total } = useElementSize(host)
  const rail = computed(() => total.value > 0 && total.value < 1100)
  const narrow = computed(() => total.value > 0 && total.value < 800)
  const KEY = 'wiki-editor-side-width'
  const stored = ref(0)
  onMounted(() => {
    try {
      stored.value = Number(localStorage.getItem(KEY)) || 0
    } catch {
      stored.value = 0
    }
  })
  watch(stored, value => {
    try {
      localStorage.setItem(KEY, String(value))
    } catch {
      return
    }
  })
  const navWidth = computed(() => (narrow.value ? 0 : rail.value ? 56 : 224))
  const width = computed(() => {
    const room = (total.value || 1280) - navWidth.value
    if (narrow.value) return room
    const wanted = stored.value || Math.round(room * 0.42)
    return Math.min(Math.round(room * 0.7), Math.max(380, wanted))
  })
  const overlay = computed(() => rail.value)
  const dragging = ref(false)
  let startX = 0
  let startWidth = 0
  function begin(event: PointerEvent) {
    dragging.value = true
    startX = event.clientX
    startWidth = width.value
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  useEventListener('pointermove', (event: PointerEvent) => {
    if (dragging.value) stored.value = Math.max(380, startWidth + startX - event.clientX)
  })
  useEventListener('pointerup', () => (dragging.value = false))
  function nudge(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    stored.value = Math.max(380, width.value + (event.key === 'ArrowLeft' ? 32 : -32))
  }
  const transition = computed(() =>
    dragging.value ? { duration: 0 } : { duration: 0.24, ease: [0.2, 0, 0, 1] as const },
  )
  watch(
    () => props.contentKey,
    () => (parts.value = false),
  )
  const center = useTemplateRef<InstanceType<typeof ScrollArea>>('center')
  watch(
    () => props.page,
    () => center.value?.viewport?.scrollTo({ top: 0 }),
    { flush: 'post' },
  )
  const { ready, loading, start } = useDeferredMount()
  watch(
    () => [props.open, props.contentKey] as const,
    ([open], [was]) => void start(open, was ? 0 : 240),
  )
  onMounted(() => void start(props.open, 240))
</script>

<template>
  <Inline
    ref="host"
    gap="none"
    align="stretch"
    :wrap="false"
    class="relative h-full min-h-0 overflow-hidden"
  >
    <Stack
      v-if="!narrow"
      gap="none"
      data-pane="left"
      :class="cn('h-full shrink-0 border-e border-line bg-surface', rail ? 'w-14' : 'w-56')"
    >
      <slot name="left" :rail="rail" />
    </Stack>
    <Stack gap="none" data-pane="center" class="h-full min-w-0 flex-1">
      <ScrollArea ref="center" class="min-h-0 flex-1">
        <slot name="center" :narrow="narrow" />
      </ScrollArea>
      <slot name="footer" />
    </Stack>
    <AnimatePresence :initial="false">
      <motion.aside
        v-if="open"
        :key="overlay ? 'overlay' : 'docked'"
        data-pane="side"
        :initial="overlay ? { x: width } : { width: 0 }"
        :animate="overlay ? { x: 0 } : { width }"
        :exit="overlay ? { x: width } : { width: 0 }"
        :transition="transition"
        :style="overlay ? { width: `${width}px` } : undefined"
        :class="
          cn(
            'h-full shrink-0 overflow-hidden border-s border-line bg-surface',
            overlay ? 'absolute inset-y-0 end-0 z-30 shadow-xl' : 'relative',
          )
        "
      >
        <Stack
          v-if="!narrow"
          role="separator"
          aria-orientation="vertical"
          tabindex="0"
          :aria-label="t('wiki.frame.resize')"
          :class="
            cn(
              'absolute inset-y-0 start-0 z-10 w-1.5 cursor-col-resize hn-transition hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none',
              dragging && 'bg-accent-soft',
            )
          "
          @pointerdown="begin"
          @keydown="nudge"
        />
        <Stack gap="none" class="absolute inset-y-0 end-0" :style="{ width: `${width}px` }">
          <AnimatePresence mode="wait" :initial="false">
            <motion.div
              :key="contentKey"
              :initial="{ opacity: 0 }"
              :animate="{ opacity: 1 }"
              :exit="{ opacity: 0 }"
              :transition="{ duration: 0.12 }"
              class="flex h-full min-h-0 flex-col"
            >
              <slot v-if="ready" name="right" />
            </motion.div>
          </AnimatePresence>
          <LoadingOverlay :visible="loading" :delay="0" />
        </Stack>
      </motion.aside>
    </AnimatePresence>
    <Drawer v-if="narrow" v-model:open="parts" side="start" size="sm" :title="title">
      <template #content><slot name="left" :rail="false" /></template>
    </Drawer>
  </Inline>
</template>

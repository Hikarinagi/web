<script setup lang="ts">
  import { Grid, Stack, Tour, type TourStep, type TourTarget } from '@hina-ui/vue'
  import { useMediaQuery } from '@vueuse/core'
  import type { ComponentPublicInstance } from 'vue'
  import type { MangaReaderDirection, MangaReaderMode } from './lib/settings'
  import { mangaTourSteps, type MangaTourTarget } from './lib/tour'
  import { mangaTourPlay, type MangaTourDemo, type MangaTourEnv } from './lib/tour-plays'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'MangaReaderTour' })

  const props = defineProps<{
    open: boolean
    mode: MangaReaderMode
    direction: MangaReaderDirection
    tapSides: boolean
    zoomable: boolean
    narrow: boolean
    dark: boolean
    demo: MangaTourDemo
  }>()
  const emit = defineEmits<{ close: [] }>()
  const { t } = useLocaleText()

  const coarsePointer = useMediaQuery('(pointer: coarse)')
  const step = ref(1)
  const outlined = ref<MangaTourTarget | null>(null)
  const left = useTemplateRef<ComponentPublicInstance>('left')
  const center = useTemplateRef<ComponentPublicInstance>('center')
  const right = useTemplateRef<ComponentPublicInstance>('right')
  const band = useTemplateRef<ComponentPublicInstance>('band')
  const rtl = computed(() => props.direction === 'rtl')

  const plan = computed(() =>
    mangaTourSteps({
      coarsePointer: coarsePointer.value,
      zoomable: props.zoomable,
      mode: props.mode,
      direction: props.direction,
      tapSides: props.tapSides,
      narrow: props.narrow,
    }),
  )

  const pageBox = () =>
    props.narrow ? (unrefElement(band)?.getBoundingClientRect() ?? null) : props.demo.pageBox()

  const targets: Record<MangaTourTarget, TourTarget> = {
    next: () => unrefElement(rtl.value ? left : right),
    previous: () => unrefElement(rtl.value ? right : left),
    center: () => unrefElement(center),
    page: () => (props.narrow ? unrefElement(band) : pageBox()),
    pager: () => props.demo.pagerBox(),
    pageNumber: '[data-tour="page-number"]',
    jump: '[role="dialog"]:has([data-tour="jump"])',
    settings: '[data-tour="settings"]',
    panel: '[role="dialog"]:has([data-tour="settings-panel"])',
    guide: '[data-tour="guide"]',
  }

  const env = computed<MangaTourEnv>(() => ({
    demo: props.demo,
    target: key => targets[key],
    page: pageBox,
    outline: key => (outlined.value = key),
    viewport: () => ({ width: window.innerWidth, height: window.innerHeight }),
    rtl: rtl.value,
    coarse: coarsePointer.value,
  }))

  const steps = computed<TourStep[]>(() =>
    plan.value.map(item => ({
      title: item.title,
      description: item.description,
      target: targets[item.target],
      side: item.side,
      align: item.align,
      padding: item.padding,
      scroll: false,
      wait: item.chrome ? 1500 : 0,
      play: mangaTourPlay(item, env.value),
    })),
  )

  const ringed = computed(() =>
    props.open ? (outlined.value ?? plan.value[step.value - 1]?.target ?? null) : null,
  )
  const rings = computed(() => {
    const key = ringed.value
    const side = (zone: 'left' | 'right') =>
      (key === 'next' && (zone === 'left') === rtl.value) ||
      (key === 'previous' && (zone === 'right') === rtl.value)
    return {
      left: side('left'),
      center: key === 'center',
      right: side('right'),
      band: props.narrow && key === 'page',
    }
  })
  const zone = computed(() =>
    cn(
      'row-start-1 rounded-lg border-2 border-transparent transition-colors',
      props.narrow ? 'h-3/5' : 'h-full',
    ),
  )

  async function beforeChange(next: number) {
    props.demo.chrome(plan.value[next - 1]?.chrome ?? false)
    await nextTick()
  }

  watch(
    () => props.open,
    open => {
      outlined.value = null
      props.demo.chrome(false)
      if (open) step.value = 1
    },
  )
</script>

<template>
  <Grid
    :cols="3"
    gap="none"
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 grid-rows-1 items-center gap-4 p-2"
    :class="narrow ? undefined : 'py-4'"
  >
    <Stack ref="left" gap="none" :class="cn(zone, 'col-start-1', rings.left && 'border-accent')" />
    <Stack
      ref="center"
      gap="none"
      :class="cn(zone, 'col-start-2', rings.center && 'border-accent')"
    />
    <Stack
      ref="right"
      gap="none"
      :class="cn(zone, 'col-start-3', rings.right && 'border-accent')"
    />
    <Stack
      ref="band"
      gap="none"
      :class="cn(zone, 'col-span-3 col-start-1', rings.band && 'border-accent')"
    />
  </Grid>
  <Tour
    v-model:step="step"
    :open="open"
    :steps="steps"
    mask="dim"
    block-page
    :finish-text="t('common.startReading')"
    :before-change="beforeChange"
    :class="dark ? 'dark' : undefined"
    @update:open="value => value || emit('close')"
  />
</template>

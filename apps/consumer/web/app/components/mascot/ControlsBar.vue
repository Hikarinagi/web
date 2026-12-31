<script setup lang="ts">
  import {
    Card,
    Center,
    Divider,
    IconButton,
    Inline,
    Popover,
    Stack,
    Switch,
    Text,
  } from '@hina-ui/vue'
  import { ArrowLeftRight, Bookmark, Dices, Glasses, GripVertical, ScrollText } from '@lucide/vue'
  import { emitMascotEvent } from '~/features/mascot/bus'
  import { getEntryMeta, getNextEntry, getOutfits } from '~/features/mascot/config'
  import { getProps } from '~/features/mascot/dialogue'
  import { isFortuneDay } from '~/features/new-year/calendar'
  import { siteNow } from '~/features/new-year/clock'

  defineOptions({ name: 'MascotControlsBar' })

  const props = defineProps<{
    visible: boolean
    pickingEntry: boolean
  }>()

  const emit = defineEmits<{
    switch: []
    randomEntry: []
    minimize: []
    popoverChange: [open: boolean]
    dockDown: [event: PointerEvent]
    scalePreview: [value: number | null]
  }>()

  const store = useMascotStore()
  const { t } = useLocaleText()

  const outfitsOpen = ref(false)
  const propsOpen = ref(false)
  const settingsOpen = ref(false)
  const suppressTooltips = ref(false)
  const fortuneDay = ref(false)

  const outfitList = computed(() => getOutfits(store.character))
  const propList = computed(() => getProps(store.character))
  const popoverSide = computed(() => (store.dockSide === 'left' ? 'right' : 'left'))
  const nextEntry = computed(() => getNextEntry(store.character))

  const switchLabel = computed(() => {
    if (!nextEntry.value || nextEntry.value.id === store.character) return ''
    const key = getEntryMeta(nextEntry.value).switchToLabelKey
    return key ? t(key) : nextEntry.value.id
  })

  watch([outfitsOpen, propsOpen, settingsOpen], ([o, p, s]) => {
    emit('popoverChange', o || p || s)
  })

  watch(
    () => props.visible,
    shown => {
      if (shown) {
        suppressTooltips.value = false
        fortuneDay.value = isFortuneDay(siteNow())
      } else {
        suppressTooltips.value = true
        outfitsOpen.value = false
        propsOpen.value = false
        settingsOpen.value = false
      }
    },
  )

  watch(
    () => outfitList.value.length,
    len => {
      if (len <= 1) outfitsOpen.value = false
    },
  )

  watch(
    () => propList.value.length,
    len => {
      if (len === 0) propsOpen.value = false
    },
  )

  async function onMinimize() {
    suppressTooltips.value = true
    await nextTick()
    emit('minimize')
  }
</script>

<template>
  <Card
    :padded="false"
    :aria-label="t('mascot.controls.barLabel')"
    class="rounded-2xl border border-line bg-surface/90 px-1 py-1.5 shadow-lg backdrop-blur-md"
    @pointerenter="suppressTooltips = false"
  >
    <Stack gap="xs" align="center">
      <Center
        class="size-7 cursor-grab touch-none rounded-full text-muted transition-colors hover:bg-subtle hover:text-fg active:cursor-grabbing"
        @pointerdown.prevent="emit('dockDown', $event)"
      >
        <GripVertical class="size-3.5" aria-hidden="true" />
      </Center>

      <Divider class="w-4" />

      <IconButton
        v-if="switchLabel"
        :label="switchLabel"
        :tooltip="!suppressTooltips"
        :side="popoverSide"
        size="xs"
        variant="ghost"
        tone="accent"
        pill
        @click="emit('switch')"
      >
        <ArrowLeftRight aria-hidden="true" />
      </IconButton>

      <MascotWardrobePopover
        v-if="outfitList.length > 1"
        v-model:open="outfitsOpen"
        :suppress-tooltips="suppressTooltips"
      />

      <Popover
        v-if="propList.length > 0"
        v-model:open="propsOpen"
        :padded="false"
        :side="popoverSide"
        align="end"
        :side-offset="8"
        class="w-48 overflow-hidden rounded-2xl border border-line bg-surface/95 shadow-lg backdrop-blur-md"
      >
        <IconButton
          :label="t('mascot.controls.props')"
          :tooltip="!suppressTooltips"
          :side="popoverSide"
          size="xs"
          variant="ghost"
          tone="neutral"
          pill
        >
          <Glasses aria-hidden="true" />
        </IconButton>

        <template #content>
          <Stack gap="none">
            <Inline gap="xs" align="center" class="border-b border-line/70 bg-subtle/45 px-3 py-2">
              <Center class="size-5 rounded-md bg-subtle text-muted">
                <Glasses class="size-3" aria-hidden="true" />
              </Center>
              <Text size="xs" weight="semibold">{{ t('mascot.controls.propsTitle') }}</Text>
            </Inline>

            <Stack gap="xs" class="px-3 py-2.5">
              <Switch
                v-for="item in propList"
                :key="item.id"
                :model-value="store.hasProp(item.id)"
                size="sm"
                control-placement="end"
                block
                @update:model-value="store.toggleProp(item.id)"
              >
                {{ t(item.labelKey) }}
              </Switch>
            </Stack>
          </Stack>
        </template>
      </Popover>

      <IconButton
        v-if="fortuneDay"
        :label="t('mascot.controls.fortune')"
        :tooltip="!suppressTooltips"
        :side="popoverSide"
        size="xs"
        variant="ghost"
        tone="accent"
        pill
        @click="emitMascotEvent('fortune:draw', {})"
      >
        <ScrollText aria-hidden="true" />
      </IconButton>

      <IconButton
        :label="t('mascot.controls.randomEntry')"
        :tooltip="!suppressTooltips"
        :side="popoverSide"
        :loading="pickingEntry"
        size="xs"
        variant="ghost"
        tone="neutral"
        pill
        @click="emit('randomEntry')"
      >
        <Dices aria-hidden="true" />
      </IconButton>

      <MascotSettingsPopover
        v-model:open="settingsOpen"
        @scale-preview="emit('scalePreview', $event)"
      />

      <IconButton
        :label="t('mascot.controls.minimize')"
        :tooltip="!suppressTooltips"
        :side="popoverSide"
        size="xs"
        variant="ghost"
        tone="neutral"
        pill
        @pointerdown="suppressTooltips = true"
        @click="onMinimize"
      >
        <Bookmark aria-hidden="true" />
      </IconButton>
    </Stack>
  </Card>
</template>

<script setup lang="ts">
  import {
    Button,
    Center,
    Divider,
    IconButton,
    Inline,
    Popover,
    SegmentedControl,
    Slider,
    Stack,
    Switch,
    Text,
  } from '@hina-ui/vue'
  import { EyeOff, Settings } from '@lucide/vue'
  import type { MascotDockSide } from '~/features/mascot/bus'

  defineOptions({ name: 'MascotSettingsPopover' })

  const open = defineModel<boolean>('open', { default: false })

  const emit = defineEmits<{
    scalePreview: [value: number | null]
  }>()

  const store = useMascotStore()
  const { t } = useLocaleText()

  const draftScale = ref<number | null>(null)
  const shownScale = computed(() => draftScale.value ?? store.scale)
  const scalePercent = computed(() => Math.round(shownScale.value * 100))
  const popoverSide = computed(() => (store.dockSide === 'left' ? 'right' : 'left'))

  const dockOptions = computed(() => [
    { value: 'left', label: t('mascot.settings.dockLeft') },
    { value: 'right', label: t('mascot.settings.dockRight') },
  ])

  function onScale(value: number | undefined) {
    if (typeof value !== 'number') return
    draftScale.value = value
    emit('scalePreview', value)
  }

  function onScaleCommit(value: number) {
    store.setScale(value)
    draftScale.value = null
    emit('scalePreview', null)
  }

  watch(open, isOpen => {
    if (!isOpen && draftScale.value !== null) onScaleCommit(draftScale.value)
  })

  function onDock(value: string | number | undefined) {
    if (value === 'left' || value === 'right') {
      store.setDockSide(value as MascotDockSide)
    }
  }

  function onHide() {
    open.value = false
    store.setMode('hidden')
  }
</script>

<template>
  <Popover
    v-model:open="open"
    :padded="false"
    :side="popoverSide"
    align="end"
    :side-offset="8"
    class="w-64 overflow-hidden rounded-2xl border border-line bg-surface/95 shadow-lg backdrop-blur-md"
  >
    <IconButton
      :label="t('mascot.controls.settings')"
      :side="popoverSide"
      size="xs"
      variant="ghost"
      tone="neutral"
      pill
    >
      <Settings aria-hidden="true" />
    </IconButton>

    <template #content>
      <Stack gap="none">
        <Inline gap="xs" align="center" class="border-b border-line/70 bg-subtle/45 px-3 py-2">
          <Center class="size-5 rounded-md bg-subtle text-muted">
            <Settings class="size-3" aria-hidden="true" />
          </Center>
          <Text size="xs" weight="semibold">{{ t('mascot.settings.title') }}</Text>
        </Inline>

        <Stack gap="sm" class="p-3">
          <Stack gap="xs">
            <Inline justify="between" align="center">
              <Text size="xs" tone="muted">{{ t('mascot.settings.scale') }}</Text>
              <Text size="xs" weight="medium" class="tabular-nums">
                {{ t('mascot.settings.scaleValue', { percent: scalePercent }) }}
              </Text>
            </Inline>
            <Slider
              :model-value="shownScale"
              :min="0.75"
              :max="1.35"
              :step="0.001"
              size="sm"
              label="none"
              @update:model-value="onScale"
              @commit="onScaleCommit"
            />
          </Stack>

          <Stack gap="xs">
            <Text size="xs" tone="muted">{{ t('mascot.settings.dockSide') }}</Text>
            <SegmentedControl
              :model-value="store.dockSide"
              :options="dockOptions"
              size="sm"
              block
              @update:model-value="onDock"
            />
          </Stack>

          <Divider />

          <Stack gap="xs">
            <Switch
              :model-value="store.gazeEnabled"
              size="sm"
              :description="t('mascot.settings.gazeHint')"
              control-placement="end"
              block
              @update:model-value="store.setGaze"
            >
              {{ t('mascot.settings.gaze') }}
            </Switch>

            <Switch
              :model-value="store.speechEnabled"
              size="sm"
              :description="t('mascot.settings.speechHint')"
              control-placement="end"
              block
              @update:model-value="store.setSpeech"
            >
              {{ t('mascot.settings.speech') }}
            </Switch>

            <Switch
              :model-value="store.reducedFps"
              size="sm"
              :description="t('mascot.settings.reducedFpsHint')"
              control-placement="end"
              block
              @update:model-value="store.setReducedFps"
            >
              {{ t('mascot.settings.reducedFps') }}
            </Switch>
          </Stack>

          <Divider />

          <Stack gap="xs">
            <Button size="sm" variant="soft" tone="danger" block @click="onHide">
              <template #icon>
                <EyeOff aria-hidden="true" />
              </template>
              {{ t('mascot.settings.hide') }}
            </Button>
            <Text size="xs" tone="faint">{{ t('mascot.settings.hideHint') }}</Text>
          </Stack>
        </Stack>
      </Stack>
    </template>
  </Popover>
</template>

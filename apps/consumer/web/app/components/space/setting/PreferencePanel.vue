<script setup lang="ts">
  import { Panel, Stack, Switch } from '@hina-ui/vue'
  import { useOtomeGate } from '~/features/space/useOtomeGate'
  import type { ContentLimits } from '~/utils/media/image'

  defineOptions({ name: 'SpaceSettingPreferencePanel' })

  const props = defineProps<{
    limits: ContentLimits
    hideOtome: boolean
  }>()

  const { t } = useLocaleText()
  const mascot = useMascotStore()
  const mascotVisible = computed(() => mascot.mode !== 'hidden')
  const {
    enabled: otomeHidden,
    saving: otomeSaving,
    save: saveOtome,
  } = useOtomeGate(props.hideOtome)

  function onOtome(value: boolean) {
    otomeHidden.value = value
    saveOtome(value)
  }

  function onMascot(value: boolean) {
    if (value) mascot.restore()
    else mascot.setMode('hidden')
  }
</script>

<template>
  <Stack gap="lg">
    <SpaceSettingContentLimitPanel :limits="limits" />

    <Panel
      :title="t('space.setting.otome.title')"
      :description="t('space.setting.otome.description')"
    >
      <Switch
        :model-value="otomeHidden"
        :description="t('space.setting.otome.hint')"
        control-placement="end"
        block
        :disabled="otomeSaving"
        @update:model-value="onOtome"
      >
        {{ t('space.setting.otome.toggle') }}
      </Switch>
    </Panel>

    <Panel
      :title="t('mascot.restore.panelTitle')"
      :description="t('mascot.restore.panelDescription')"
    >
      <Switch
        :model-value="mascotVisible"
        :description="t('mascot.restore.toggleHint')"
        control-placement="end"
        block
        @update:model-value="onMascot"
      >
        {{ t('mascot.restore.toggle') }}
      </Switch>
    </Panel>
  </Stack>
</template>

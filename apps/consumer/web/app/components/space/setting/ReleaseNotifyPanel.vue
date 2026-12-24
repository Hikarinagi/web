<script setup lang="ts">
  import { Panel, Stack, Switch } from '@hina-ui/vue'
  import { useReleaseNotify, type ReleaseNotifySetting } from '~/features/space/useReleaseNotify'

  defineOptions({ name: 'SpaceSettingReleaseNotifyPanel' })

  const props = defineProps<{ initial: ReleaseNotifySetting }>()

  const { t } = useLocaleText()
  const { setting, saving, save } = useReleaseNotify(props.initial)

  const STAGES = ['on_announced', 'on_released'] as const
</script>

<template>
  <Panel
    :title="t('space.setting.releaseNotify.title')"
    :description="t('space.setting.releaseNotify.description')"
  >
    <Stack gap="sm">
      <Switch
        :model-value="setting.enabled"
        :description="t('space.setting.releaseNotify.off')"
        control-placement="end"
        block
        :disabled="saving"
        @update:model-value="enabled => save({ enabled })"
      >
        {{ t('space.setting.releaseNotify.enabled') }}
      </Switch>
      <Switch
        v-for="stage in STAGES"
        :key="stage"
        :model-value="setting[stage]"
        :description="t(`space.setting.releaseNotify.stages.${stage}.description`)"
        control-placement="end"
        block
        :disabled="saving || !setting.enabled"
        @update:model-value="value => save({ [stage]: value })"
      >
        {{ t(`space.setting.releaseNotify.stages.${stage}.label`) }}
      </Switch>
    </Stack>
  </Panel>
</template>

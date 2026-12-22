<script setup lang="ts">
  import { Empty, Inline, Panel, SegmentedControl, Stack } from '@hina-ui/vue'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import {
    ENFORCEMENT_KINDS,
    enforcementQuery,
    type EnforcementResultsState,
  } from '~/features/space/enforcements'
  import { useEnforcements } from '~/features/space/useEnforcements'

  defineOptions({ name: 'SpaceSettingEnforcementList' })

  const props = defineProps<{ initial: EnforcementPageData; userId: number; banned?: boolean }>()

  const { t } = useLocaleText()
  const { displayed, pending, reload } = useEnforcements(props.initial)
  const appealing = ref<number | null>(null)
  const appealOpen = ref(false)

  function appeal(id: number) {
    appealing.value = id
    appealOpen.value = true
  }
  const list = computed(() => displayed.value.list)
  const summary = computed(() => displayed.value.summary)
  const current = computed(() => displayed.value.state)

  const stateOptions = computed(() => [
    {
      label: t('space.setting.enforcement.state.active', { count: summary.value.active }),
      value: 'active',
    },
    {
      label: t('space.setting.enforcement.state.ended', { count: summary.value.ended }),
      value: 'ended',
    },
  ])
  const KIND_OPTIONS = [
    { label: t('space.setting.enforcement.filter.all'), value: null },
    ...ENFORCEMENT_KINDS.map(kind => ({
      label: t(`space.setting.enforcement.filter.${kind}`),
      value: kind,
    })),
  ]

  function go(next: Partial<EnforcementResultsState>) {
    void navigateTo({ query: enforcementQuery({ ...current.value, ...next, page: 1 }) })
  }
  const state = computed({
    get: () => current.value.state,
    set: value => go({ state: value === 'ended' ? 'ended' : 'active' }),
  })
  const kind = computed({
    get: () => current.value.kind,
    set: value => go({ kind: value }),
  })
</script>

<template>
  <Stack gap="lg">
    <SpaceSettingEnforcementAccount
      :item="summary.account"
      :banned="banned"
      @appeal="summary.account && appeal(summary.account.id)"
    />
    <Panel
      :title="t('space.setting.enforcement.title')"
      :description="t('space.setting.enforcement.description')"
    >
      <Stack gap="md">
        <Inline justify="between" gap="sm">
          <SegmentedControl v-model="state" :options="stateOptions" size="sm" />
          <FilterSelect
            v-model="kind"
            :options="KIND_OPTIONS"
            :placeholder="t('space.setting.enforcement.filter.all')"
          />
        </Inline>
        <Stack v-if="list.items.length" gap="md" class="relative">
          <SpaceSettingEnforcementItem
            v-for="item in list.items"
            :key="item.id"
            :item="item"
            :user-id="userId"
            :banned="banned"
            @appeal="appeal(item.id)"
          />
          <LoadingOverlay :visible="pending" />
        </Stack>
        <Empty v-else :title="t(`space.setting.enforcement.empty.${current.state}`)" size="sm" />
        <Paginator
          v-if="list.meta.total_pages > 1"
          :meta="list.meta"
          :loading="pending"
          route="push"
          align="center"
        />
      </Stack>
    </Panel>
    <SpaceSettingEnforcementAppealDialog
      v-model:open="appealOpen"
      :enforcement-id="appealing"
      @submitted="reload"
    />
  </Stack>
</template>

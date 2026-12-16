<script setup lang="ts">
  import { Empty, Panel, Stack } from '@hina-ui/vue'
  import { ShieldCheck } from '@lucide/vue'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import { useEnforcements } from '~/features/space/useEnforcements'

  defineOptions({ name: 'SpaceSettingEnforcementList' })

  const props = defineProps<{ initial: EnforcementPageData; userId: number }>()

  const { t } = useLocaleText()
  const { displayed, pending, reload } = useEnforcements(props.initial)
  const list = computed(() => displayed.value.list)

  const appealing = shallowRef<EnforcementPageData['list']['items'][number] | null>(null)
  const open = ref(false)

  function appeal(item: EnforcementPageData['list']['items'][number]) {
    appealing.value = item
    open.value = true
  }
</script>

<template>
  <Panel
    :title="t('space.setting.enforcement.title')"
    :description="t('space.setting.enforcement.description')"
    :count="list.meta.total_items"
    :padded="false"
  >
    <Stack v-if="list.items.length" gap="none" class="relative divide-y divide-line">
      <SpaceSettingEnforcementItem
        v-for="item in list.items"
        :key="item.id"
        :item="item"
        :user-id="userId"
        @appeal="appeal(item)"
      />
      <LoadingOverlay :visible="pending" />
    </Stack>
    <Empty
      v-else
      :title="t('space.setting.enforcement.empty.title')"
      :description="t('space.setting.enforcement.empty.description')"
      size="sm"
      class="p-(--hn-panel-p)"
    >
      <template #icon><ShieldCheck class="size-8 text-faint" /></template>
    </Empty>
    <Stack
      v-if="list.meta.total_pages > 1"
      as="footer"
      gap="none"
      class="border-t border-line px-(--hn-panel-p) py-3"
    >
      <Paginator :meta="list.meta" :loading="pending" route="push" align="center" />
    </Stack>
  </Panel>

  <SpaceSettingEnforcementAppealDialog
    v-model:open="open"
    :enforcement-id="appealing?.id ?? null"
    @submitted="reload"
  />
</template>

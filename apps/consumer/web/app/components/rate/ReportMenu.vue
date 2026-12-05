<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem } from '@hina-ui/vue'
  import { Ellipsis, Flag } from '@lucide/vue'
  import { reportRate, type RateReportKind } from '~/features/report/rate'
  import type { ReportBody } from '~/features/report/report'

  defineOptions({ name: 'RateReportMenu' })

  const props = withDefaults(
    defineProps<{
      kind: RateReportKind
      workId: number
      rateId: number
      raterId?: number | null
      size?: 'sm' | 'md'
    }>(),
    { raterId: null, size: 'sm' },
  )

  const { t } = useLocaleText()
  const auth = useAuthStore()
  const { requireLogin } = useAuthGate()
  const visible = ref(false)

  const isMine = computed(() => auth.user?.id != null && props.raterId === auth.user.id)

  function open() {
    if (!requireLogin()) return
    visible.value = true
  }

  function submit(body: ReportBody) {
    return reportRate(props.kind, props.workId, props.rateId, body)
  }
</script>

<template>
  <template v-if="!isMine">
    <DropdownMenu :label="t('rate.menu.label')" align="end">
      <IconButton :label="t('common.more')" :tooltip="false" :size="size" aria-haspopup="menu">
        <Ellipsis />
      </IconButton>

      <template #content>
        <DropdownMenuItem @select="open">
          <template #icon><Flag /></template>
          {{ t('common.report') }}
        </DropdownMenuItem>
      </template>
    </DropdownMenu>

    <ReportDialog v-model:visible="visible" :title="t('rate.menu.reportTitle')" :submit="submit" />
  </template>
</template>

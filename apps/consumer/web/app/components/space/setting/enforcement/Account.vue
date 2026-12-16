<script setup lang="ts">
  import { Alert, Stack, Text } from '@hina-ui/vue'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'SpaceSettingEnforcementAccount' })

  const props = defineProps<{
    item: NonNullable<EnforcementPageData['summary']['account']>
  }>()

  const { t } = useLocaleText()

  const ACCOUNT_ACTIONS = ['WARN', 'RESTRICT', 'BAN'] as const
  const action = computed(
    () => ACCOUNT_ACTIONS.find(known => known === props.item.action) ?? 'RESTRICT',
  )
</script>

<template>
  <Alert
    :tone="action === 'WARN' ? 'warning' : 'danger'"
    :title="t(`space.setting.enforcement.account.${action}`)"
  >
    <Stack gap="xs">
      <Text v-for="(reason, index) in item.reasons" :key="index" size="sm">
        {{ index === 0 ? t('space.setting.enforcement.reason', { reason }) : reason }}
      </Text>
      <Text v-if="item.expires_at" size="sm">
        {{
          t('space.setting.enforcement.account.until', {
            date: formatDate(item.expires_at, 'date', { timeZone: 'Asia/Shanghai' }),
          })
        }}
      </Text>
    </Stack>
  </Alert>
</template>

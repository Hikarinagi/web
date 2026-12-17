<script setup lang="ts">
  import { Alert, Stack, Text } from '@hina-ui/vue'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'SpaceSettingEnforcementAccount' })

  const props = defineProps<{ item: EnforcementPageData['summary']['account'] }>()

  const { t } = useLocaleText()

  const banned = computed(() => props.item?.action === 'BAN')
</script>

<template>
  <Alert
    :open="item !== null"
    tone="danger"
    :title="
      banned
        ? t('space.setting.enforcement.account.BAN')
        : t('space.setting.enforcement.account.RESTRICT')
    "
  >
    <Stack gap="xs">
      <Text v-if="!banned" size="sm">{{ t('space.setting.enforcement.account.effect') }}</Text>
      <Text v-for="(reason, index) in item?.reasons ?? []" :key="index" size="sm">
        {{ index === 0 ? t('space.setting.enforcement.reason', { reason }) : reason }}
      </Text>
      <Text v-if="item?.expires_at" size="sm">
        {{
          t('space.setting.enforcement.account.until', {
            date: formatDate(item.expires_at, 'date', { timeZone: 'Asia/Shanghai' }),
          })
        }}
      </Text>
    </Stack>
  </Alert>
</template>

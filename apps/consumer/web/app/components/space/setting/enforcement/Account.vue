<script setup lang="ts">
  import { Alert, Button, Stack, Text } from '@hina-ui/vue'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'SpaceSettingEnforcementAccount' })

  const props = defineProps<{
    item: EnforcementPageData['summary']['account']
    banned?: boolean
  }>()
  const emit = defineEmits<{ appeal: [] }>()

  const { t } = useLocaleText()

  const isBan = computed(() => props.banned || props.item?.action === 'BAN')
  const appeal = computed(() => {
    const status = props.item?.appeal?.status
    if (!status) return null
    return props.banned && status === 'PENDING'
      ? t('space.setting.enforcement.appealPending')
      : t(`space.setting.enforcement.appealStatus.${status}`)
  })
</script>

<template>
  <Alert
    :open="banned || item !== null"
    tone="danger"
    :title="
      isBan
        ? t('space.setting.enforcement.account.BAN')
        : t('space.setting.enforcement.account.RESTRICT')
    "
  >
    <Stack gap="xs">
      <Text v-if="!isBan" size="sm">{{ t('space.setting.enforcement.account.effect') }}</Text>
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
      <Text v-if="appeal" size="sm">{{ appeal }}</Text>
      <Text v-if="item?.appeal?.decision_note" size="sm">
        {{ t('space.setting.enforcement.reply', { note: item.appeal.decision_note }) }}
      </Text>
    </Stack>
    <template v-if="item?.appealable" #actions>
      <Button size="sm" variant="outline" tone="neutral" @click="emit('appeal')">
        {{ t('space.setting.enforcement.appeal') }}
      </Button>
    </template>
  </Alert>
</template>

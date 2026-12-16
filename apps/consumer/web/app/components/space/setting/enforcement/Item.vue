<script setup lang="ts">
  import { Button, Inline, Link, Stack, Tag, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import {
    enforcementAction,
    enforcementLink,
    enforcementTarget,
  } from '~/features/space/enforcements'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'SpaceSettingEnforcementItem' })

  const props = defineProps<{
    item: EnforcementPageData['list']['items'][number]
    userId: number
  }>()
  const emit = defineEmits<{ appeal: [] }>()

  const { t } = useLocaleText()

  const APPEAL_TONE = { PENDING: 'warning', UPHELD: 'success', DENIED: 'neutral' } as const

  const kind = computed(() => enforcementTarget(props.item.target_type))
  const subject = computed(() => {
    const label = t(`space.setting.enforcement.kind.${kind.value}`)
    if (props.item.target_work) {
      return t('space.setting.enforcement.subject.rate', { work: props.item.target_work })
    }
    if (props.item.target_title) {
      return t('space.setting.enforcement.subject.titled', {
        kind: label,
        title: props.item.target_title,
      })
    }
    return label
  })
  const headline = computed(() =>
    t(`space.setting.enforcement.headline.${enforcementAction(props.item.action)}`, {
      subject: subject.value,
    }),
  )
  const link = computed(() => enforcementLink(props.item, props.userId))
  const state = computed(() => {
    const { revoked_at, expires_at, active } = props.item
    if (revoked_at) {
      return t(
        kind.value === 'account'
          ? 'space.setting.enforcement.restored.account'
          : 'space.setting.enforcement.restored.content',
        { date: formatDate(revoked_at, 'date') },
      )
    }
    if (!expires_at) return null
    return t(active ? 'space.setting.enforcement.ends' : 'space.setting.enforcement.ended', {
      date: formatDate(expires_at, 'date'),
    })
  })
</script>

<template>
  <Inline justify="between" align="start" gap="md" :wrap="false" class="px-(--hn-panel-p) py-4">
    <Stack gap="xs" class="min-w-0">
      <Link v-if="link" :as="NuxtLink" :to="link" class="font-medium">{{ headline }}</Link>
      <Text v-else weight="medium">{{ headline }}</Text>
      <Text v-for="(reason, index) in item.reasons" :key="index" size="sm">
        {{ index === 0 ? t('space.setting.enforcement.reason', { reason }) : reason }}
      </Text>
      <Inline gap="md">
        <Text size="sm" tone="muted">
          {{
            t('space.setting.enforcement.handled', { date: formatDate(item.created_at, 'date') })
          }}
        </Text>
        <Text v-if="state" size="sm" tone="muted">{{ state }}</Text>
      </Inline>
      <Text v-if="item.appeal?.decision_note" size="sm" tone="muted">
        {{ t('space.setting.enforcement.reply', { note: item.appeal.decision_note }) }}
      </Text>
    </Stack>
    <Tag v-if="item.appeal" :tone="APPEAL_TONE[item.appeal.status]" class="shrink-0">
      {{ t(`space.setting.enforcement.appealStatus.${item.appeal.status}`) }}
    </Tag>
    <Button
      v-else-if="item.appealable"
      size="sm"
      variant="outline"
      tone="neutral"
      class="shrink-0"
      @click="emit('appeal')"
    >
      {{ t('space.setting.enforcement.appeal') }}
    </Button>
  </Inline>
</template>

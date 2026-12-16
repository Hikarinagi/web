<script setup lang="ts">
  import {
    Button,
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Inline,
    Link,
    Stack,
    Tag,
    Text,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import { enforcementLink, enforcementTarget } from '~/features/space/enforcements'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'SpaceSettingEnforcementItem' })

  const props = defineProps<{
    item: EnforcementPageData['list']['items'][number]
    userId: number
  }>()
  const emit = defineEmits<{ appeal: [] }>()

  const { t, d } = useLocaleText()

  const APPEAL_TONE = { PENDING: 'warning', UPHELD: 'success', DENIED: 'neutral' } as const

  const target = computed(() =>
    t(`space.setting.enforcement.target.${enforcementTarget(props.item.target_type)}`),
  )
  const subject = computed(() =>
    props.item.target_title
      ? t('space.setting.enforcement.subject', {
          target: target.value,
          title: props.item.target_title,
        })
      : target.value,
  )
  const link = computed(() => enforcementLink(props.item, props.userId))

  function at(value: string) {
    return t('space.setting.enforcement.time', {
      date: formatDate(value, 'date'),
      time: d(Date.parse(value), 'time'),
    })
  }
</script>

<template>
  <Stack gap="sm" class="px-(--hn-panel-p) py-4">
    <Inline justify="between" gap="sm" :wrap="false">
      <Inline gap="sm" class="min-w-0">
        <Tag :tone="item.active ? 'danger' : 'neutral'">
          {{ t(`space.setting.enforcement.action.${item.action}`) }}
        </Tag>
        <Link v-if="link" :as="NuxtLink" :to="link" class="min-w-0 truncate">{{ subject }}</Link>
        <Text v-else weight="medium" truncate class="min-w-0">{{ subject }}</Text>
      </Inline>
      <Button
        v-if="item.appealable"
        size="sm"
        variant="outline"
        tone="neutral"
        class="shrink-0"
        @click="emit('appeal')"
      >
        {{ t('space.setting.enforcement.appeal') }}
      </Button>
    </Inline>

    <DescriptionList orientation="horizontal" class="text-sm">
      <template v-if="item.reasons.length">
        <DescriptionTerm>{{ t('space.setting.enforcement.reasons') }}</DescriptionTerm>
        <DescriptionDetails v-for="(reason, index) in item.reasons" :key="index">
          {{ reason }}
        </DescriptionDetails>
      </template>
      <DescriptionTerm>{{ t('space.setting.enforcement.createdAt') }}</DescriptionTerm>
      <DescriptionDetails>
        <Inline gap="sm">
          <Text as="span" size="sm">{{ at(item.created_at) }}</Text>
          <Text as="span" size="sm" tone="muted">
            {{
              item.active
                ? t('space.setting.enforcement.active')
                : t('space.setting.enforcement.inactive')
            }}
          </Text>
        </Inline>
      </DescriptionDetails>
      <template v-if="item.expires_at">
        <DescriptionTerm>{{ t('space.setting.enforcement.expiresAt') }}</DescriptionTerm>
        <DescriptionDetails>{{ at(item.expires_at) }}</DescriptionDetails>
      </template>
      <template v-if="item.appeal">
        <DescriptionTerm>{{ t('space.setting.enforcement.appealState') }}</DescriptionTerm>
        <DescriptionDetails>
          <Stack gap="xs">
            <Tag :tone="APPEAL_TONE[item.appeal.status]" class="self-start">
              {{ t(`space.setting.enforcement.appealStatus.${item.appeal.status}`) }}
            </Tag>
            <Text v-if="item.appeal.decision_note" size="sm" tone="muted">
              {{ t('space.setting.enforcement.decisionNote', { note: item.appeal.decision_note }) }}
            </Text>
          </Stack>
        </DescriptionDetails>
      </template>
    </DescriptionList>
  </Stack>
</template>

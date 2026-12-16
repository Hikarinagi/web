<script setup lang="ts">
  import { Button, Card, Inline, Link, Stack, Tag, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import {
    enforcementAction,
    enforcementEdit,
    enforcementLink,
    enforcementTarget,
  } from '~/features/space/enforcements'
  import { formatDate } from '~/utils/time-format'

  defineOptions({ name: 'SpaceSettingEnforcementItem' })

  const props = defineProps<{
    item: EnforcementPageData['list']['items'][number]
    userId: number
  }>()
  const emit = defineEmits<{ appealed: [] }>()

  const { t } = useLocaleText()
  const writing = ref(false)

  const APPEAL_TONE = { PENDING: 'warning', UPHELD: 'success', DENIED: 'neutral' } as const

  const kind = computed(() => enforcementTarget(props.item.target_type))
  const tag = computed(() => {
    if (props.item.active) {
      const action = enforcementAction(props.item.action)
      return {
        tone: action === 'WARN' ? 'warning' : 'danger',
        text: t(`space.setting.enforcement.tag.${action}`),
      } as const
    }
    return props.item.revoked_at
      ? ({ tone: 'success', text: t('space.setting.enforcement.tag.restored') } as const)
      : ({ tone: 'neutral', text: t('space.setting.enforcement.tag.expired') } as const)
  })
  const title = computed(() => {
    const action = enforcementAction(props.item.action)
    if (kind.value === 'account' && action !== 'VOID' && action !== 'REMOVE') {
      return t(`space.setting.enforcement.account.${action}`)
    }
    return props.item.target_work
      ? t('space.setting.enforcement.rate', { work: props.item.target_work })
      : (props.item.target_title ?? t(`space.setting.enforcement.kind.${kind.value}`))
  })
  const excerpt = computed(() => (props.item.target_work ? props.item.target_title : null))
  const href = computed(() => enforcementLink(props.item, props.userId))
  const edit = computed(() =>
    props.item.appeal ? null : enforcementEdit(props.item, props.userId),
  )
  const ended = computed(() => {
    const { revoked_at, expires_at } = props.item
    if (revoked_at) {
      const key =
        kind.value === 'account'
          ? 'space.setting.enforcement.restored.account'
          : 'space.setting.enforcement.restored.content'
      return t(key, { date: formatDate(revoked_at, 'date', { timeZone: 'Asia/Shanghai' }) })
    }
    if (!props.item.active && expires_at) {
      return t('space.setting.enforcement.ended', {
        date: formatDate(expires_at, 'date', { timeZone: 'Asia/Shanghai' }),
      })
    }
    return null
  })
</script>

<template>
  <Card>
    <Stack gap="md">
      <Inline justify="between" gap="sm">
        <Inline gap="sm">
          <Tag :tone="tag.tone">{{ tag.text }}</Tag>
          <Text size="sm" tone="muted">{{ t(`space.setting.enforcement.kind.${kind}`) }}</Text>
        </Inline>
        <Text size="sm" tone="muted">
          {{
            t('space.setting.enforcement.handled', {
              date: formatDate(item.created_at, 'date', { timeZone: 'Asia/Shanghai' }),
            })
          }}
        </Text>
      </Inline>

      <Inline gap="md" align="start" :wrap="false">
        <HikariImage
          v-if="item.cover"
          :src="item.cover"
          :alt="title"
          :ratio="1"
          class="w-16 shrink-0 overflow-hidden rounded-md"
          image-class="size-full object-cover"
          :processing="{ width: 128, quality: 80, fit: 'cover' }"
        />
        <Stack gap="xs" class="min-w-0">
          <Link v-if="href" :as="NuxtLink" :to="href" class="line-clamp-2 font-medium">
            {{ title }}
          </Link>
          <Text v-else weight="medium" class="line-clamp-2">{{ title }}</Text>
          <Text v-if="excerpt" size="sm" tone="muted" class="line-clamp-2">{{ excerpt }}</Text>
        </Stack>
      </Inline>

      <Stack v-if="item.reasons.length" gap="xs">
        <Text v-for="(reason, index) in item.reasons" :key="index" size="sm">
          {{ index === 0 ? t('space.setting.enforcement.reason', { reason }) : reason }}
        </Text>
      </Stack>

      <Stack v-if="item.appeal" gap="xs">
        <Tag :tone="APPEAL_TONE[item.appeal.status]" class="self-start">
          {{ t(`space.setting.enforcement.appealStatus.${item.appeal.status}`) }}
        </Tag>
        <Text v-if="item.appeal.decision_note" size="sm" tone="muted">
          {{ t('space.setting.enforcement.reply', { note: item.appeal.decision_note }) }}
        </Text>
      </Stack>
      <Text v-if="ended" size="sm" tone="muted">{{ ended }}</Text>

      <SpaceSettingEnforcementAppealForm
        v-if="writing"
        :enforcement-id="item.id"
        @submitted="emit('appealed')"
        @cancel="writing = false"
      />
      <Inline v-else-if="edit || item.appealable" justify="between" gap="sm">
        <Text size="sm" tone="muted">
          {{
            edit
              ? t('space.setting.enforcement.hint.edit')
              : t('space.setting.enforcement.hint.appeal')
          }}
        </Text>
        <Inline gap="sm">
          <Button v-if="edit" :as="NuxtLink" :to="edit" size="sm">
            {{ t('space.setting.enforcement.edit') }}
          </Button>
          <Button
            v-if="item.appealable"
            size="sm"
            variant="outline"
            tone="neutral"
            @click="writing = true"
          >
            {{ t('space.setting.enforcement.appeal') }}
          </Button>
        </Inline>
      </Inline>
    </Stack>
  </Card>
</template>

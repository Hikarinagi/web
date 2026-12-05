<script setup lang="ts">
  import { Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { revisionTime } from '~/features/entry/time'
  import type { Withdrawal } from '~/features/wiki/changes'
  import { reasonLabel } from '~/features/wiki/value-text'
  import { displayName } from '~/utils/user'

  defineOptions({ name: 'WikiDiffWithdrawal' })

  defineProps<{ withdrawal: Withdrawal }>()
  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="none" class="min-w-0">
    <Text size="xs" tone="warning">
      <LocaleMessage
        keypath="wiki.diff.withdrawnIn"
        :params="{ time: revisionTime(withdrawal.withdrawn_at) }"
      >
        <template #link>
          <Link :as="NuxtLink" :to="`/create/wiki/changes/${withdrawal.edit_id}`">{{
            t('wiki.changes.another')
          }}</Link>
        </template>
      </LocaleMessage>
    </Text>
    <Text size="xs" tone="muted">
      {{ t('wiki.diff.withdrawnBy', { name: displayName(withdrawal.editor) }) }}
    </Text>
    <Text v-if="withdrawal.reason" size="xs" tone="muted">
      {{ t('wiki.diff.reason', { reason: reasonLabel(withdrawal.reason) }) }}
    </Text>
    <Text v-if="withdrawal.note" size="xs" tone="muted">
      {{ t('wiki.diff.note', { note: withdrawal.note }) }}
    </Text>
    <template v-for="(source, index) in withdrawal.sources" :key="index">
      <Text v-if="source.url" size="xs" tone="muted">
        <LocaleMessage keypath="wiki.diff.contradicting">
          <template #link>
            <Link :href="source.url" target="_blank" rel="noreferrer">{{ source.url }}</Link>
          </template>
        </LocaleMessage>
      </Text>
      <Text v-if="source.excerpt" size="xs" tone="muted">
        {{ t('wiki.diff.excerpt', { excerpt: source.excerpt }) }}
      </Text>
    </template>
  </Stack>
</template>

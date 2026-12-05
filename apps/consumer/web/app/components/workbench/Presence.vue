<script setup lang="ts">
  import { Inline, Text } from '@hina-ui/vue'
  import type { components } from '@hikarinagi/api-contract/v3'
  import { displayName } from '~/utils/user'

  const props = defineProps<{ users: components['schemas']['UserRefDto'][] }>()
  const { t } = useLocaleText()

  const names = computed(() =>
    props.users.map(user => displayName(user)).join(t('common.listSeparator')),
  )
</script>

<template>
  <Inline
    v-if="users.length"
    v-tooltip="t('workbench.presence.editing', { names })"
    gap="xs"
    align="center"
    :wrap="false"
  >
    <AvatarStack :users="users" :max="5" size="sm" />
    <Text size="xs" tone="muted" class="shrink-0 whitespace-nowrap">
      {{ t('workbench.presence.online', { count: users.length }) }}
    </Text>
  </Inline>
</template>

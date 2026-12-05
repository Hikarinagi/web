<script setup lang="ts">
  import { Inline, Stack, Tag, Text } from '@hina-ui/vue'

  defineOptions({ name: 'EmojiOwnedSetHeader' })

  defineProps<{
    name: string
    visibilityPublic: boolean
    emojiCount: number
    subscriberCount: number
  }>()

  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="xs" class="min-w-0">
    <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
      <Text as="span" size="sm" weight="semibold" truncate class="min-w-0 font-mono">
        {{ name }}
      </Text>
      <Tag size="sm" :tone="visibilityPublic ? 'success' : 'neutral'" class="shrink-0">
        {{ visibilityPublic ? t('common.visibility.PUBLIC') : t('emoji.set.private') }}
      </Tag>
    </Inline>
    <Inline gap="sm">
      <Text size="xs" tone="muted">{{ t('emoji.count', { count: emojiCount }) }}</Text>
      <Text size="xs" tone="muted">
        {{ t('emoji.set.subscribers', { count: subscriberCount }) }}
      </Text>
    </Inline>
  </Stack>
</template>

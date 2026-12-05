<script setup lang="ts">
  import { Inline, SegmentedControl, Text } from '@hina-ui/vue'
  import { composerKindOptions } from './composables/useComposer'

  defineOptions({ name: 'FeedComposerTrigger' })

  const auth = useAuthStore()
  defineEmits<{ compose: [] }>()
  const { t } = useLocaleText()
  const kindOptions = composerKindOptions()
</script>

<template>
  <Inline
    gap="md"
    :wrap="false"
    class="cursor-text px-4 py-4 text-(length:--composer-text-size) leading-(--composer-leading)"
    @click="$emit('compose')"
  >
    <Avatar :user="auth.user" class="size-9! shrink-0" />
    <Text size="inherit" class="flex-1 text-(--editor-placeholder-color)">
      {{ t('feed.composer.placeholder') }}
    </Text>
    <SegmentedControl
      :options="kindOptions"
      size="sm"
      class="shrink-0"
      @click.stop="$emit('compose')"
    />
  </Inline>
</template>

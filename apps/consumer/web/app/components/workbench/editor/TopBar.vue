<script setup lang="ts">
  import { Inline, Tag } from '@hina-ui/vue'

  defineProps<{
    kind: string
    replaces?: boolean
  }>()
  const { t } = useLocaleText()
</script>

<template>
  <Inline
    gap="sm"
    align="center"
    justify="between"
    :wrap="false"
    class="h-12 shrink-0 border-b border-line bg-surface px-3"
  >
    <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
      <Tag size="sm" variant="soft" tone="neutral" class="min-w-0">{{ kind }}</Tag>
      <Tag v-if="replaces" size="sm" variant="soft" tone="info" class="shrink-0 @max-5xl:hidden">
        {{ t('workbench.editor.topBar.replaces') }}
      </Tag>
    </Inline>
    <Inline gap="md" align="center" :wrap="false" class="shrink-0 @max-3xl:gap-1">
      <Inline gap="md" align="center" :wrap="false" class="@max-5xl:hidden">
        <slot name="status" />
      </Inline>
      <slot />
    </Inline>
  </Inline>
</template>

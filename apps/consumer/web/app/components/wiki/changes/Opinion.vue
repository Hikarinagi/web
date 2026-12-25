<script setup lang="ts">
  import { Inline, Tag, Text } from '@hina-ui/vue'
  import type { EditOpinion } from '~/features/wiki/changes'

  defineOptions({ name: 'WikiChangesOpinion' })

  defineProps<{ opinion: EditOpinion; brief?: boolean }>()

  const { t } = useLocaleText()
  const TONES = { FINE: 'success', WRONG: 'danger', UNSURE: 'warning' } as const
</script>

<template>
  <Inline gap="sm" :wrap="!brief" class="min-w-0">
    <Tag size="sm" :tone="TONES[opinion.verdict]" class="shrink-0">
      {{ t(`wiki.changes.opinion.${opinion.verdict}`) }}
    </Tag>
    <Text
      v-if="opinion.note"
      as="span"
      :size="brief ? 'xs' : 'sm'"
      tone="muted"
      :truncate="brief"
      class="min-w-0"
    >
      {{ opinion.note }}
    </Text>
  </Inline>
</template>

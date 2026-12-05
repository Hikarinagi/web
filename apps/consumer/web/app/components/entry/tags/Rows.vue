<script setup lang="ts">
  import {
    Chip,
    IconButton as HnIconButton,
    Inline,
    ScrollArea,
    Stack,
    Tag,
    Text,
  } from '@hina-ui/vue'
  import { ThumbsDown } from '@lucide/vue'
  import type { WorkTagsControl } from '~/features/entry/useWorkTags'

  defineOptions({ name: 'EntryTagsRows' })
  const props = defineProps<{ control: WorkTagsControl }>()
  const { t } = useLocaleText()

  const proposed = computed(() => props.control.all.value.filter(tag => tag.proposed))
</script>

<template>
  <ScrollArea :wheel-redirect="false" class="max-h-(--tag-rows-height)">
    <Stack gap="none">
      <Inline
        v-for="tag in control.all.value"
        :key="`${tag.proposed ? 'proposal' : 'tag'}-${tag.id}`"
        gap="sm"
        align="center"
        :wrap="false"
        class="border-b border-line py-2 last:border-b-0"
      >
        <Inline gap="sm" align="center" :wrap="false" class="min-w-0 flex-1">
          <Text weight="medium" truncate>{{ tag.name }}</Text>
          <Tag v-if="tag.proposed">{{ t('entry.tags.private') }}</Tag>
        </Inline>
        <Text size="sm" tone="muted" class="w-6 text-right tabular-nums">{{ tag.likes }}</Text>
        <Chip
          selectable
          :selected="tag.mine === 1"
          size="sm"
          @update:selected="control.vote(tag, 1)"
        >
          {{ t('entry.tags.agree') }}
        </Chip>
        <HnIconButton
          :label="t('entry.tags.disagree')"
          size="sm"
          :variant="tag.mine === -1 ? 'soft' : 'ghost'"
          :tone="tag.mine === -1 ? 'danger' : 'neutral'"
          :aria-pressed="tag.mine === -1"
          :disabled="tag.proposed"
          @click="control.vote(tag, -1)"
        >
          <ThumbsDown />
        </HnIconButton>
      </Inline>
    </Stack>
  </ScrollArea>
  <Text v-for="tag in proposed" :key="tag.id" size="sm" tone="muted">
    {{ t('entry.tags.proposed', { name: tag.name }) }}
  </Text>
</template>

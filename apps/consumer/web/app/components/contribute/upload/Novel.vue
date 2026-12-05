<script setup lang="ts">
  import { Button, FileUpload, IconButton, Inline, ScrollArea, Stack, Text } from '@hina-ui/vue'
  import { Trash2 } from '@lucide/vue'
  import { useDeskSize } from '~/features/contribute/useDeskSize'
  import type { useNovelIntake } from '~/features/contribute/useNovelIntake'
  import Entry from './Entry.vue'

  const props = defineProps<{ dragging: boolean; intake: ReturnType<typeof useNovelIntake> }>()

  const { t } = useLocaleText()
  const notice = ref('')
  const { items, plan, submitting } = props.intake
  const { requireLogin } = useAuthGate()
  const { control, body, caption } = useDeskSize()
  const pending = computed(
    () => items.value.filter(item => item.stage === 'ready' && item.verdict === 'unknown').length,
  )

  function receive(value: File | File[] | null) {
    const files = Array.isArray(value) ? value : value ? [value] : []
    const epubs = files.filter(file => /\.epub$/i.test(file.name))
    notice.value = epubs.length < files.length ? t('contribute.upload.epubOnly') : ''
    if (epubs.length && requireLogin()) props.intake.add(epubs)
  }

  defineExpose({ receive })
</script>

<template>
  <Stack gap="sm">
    <Stack
      v-if="!items.length"
      gap="sm"
      align="center"
      justify="center"
      class="min-h-(--contribute-upload-height) text-center"
    >
      <Text :size="body" weight="medium">
        {{ dragging ? t('contribute.upload.release') : t('contribute.upload.drop') }}
      </Text>
      <Text :size="caption" tone="muted">{{ t('contribute.upload.multiple') }}</Text>
      <FileUpload
        :model-value="[]"
        multiple
        :list="false"
        variant="button"
        class="w-auto"
        accept=".epub,application/epub+zip"
        :aria-label="t('contribute.upload.choose')"
        @update:model-value="receive"
        @reject="notice = t('contribute.upload.epubOnly')"
      >
        {{ t('common.chooseFile') }}
      </FileUpload>
    </Stack>
    <template v-else>
      <Inline align="center" justify="between" gap="sm" :wrap="false">
        <Text :size="caption" tone="muted">
          {{ t('contribute.upload.count', { count: items.length })
          }}{{ pending ? t('contribute.upload.pending', { count: pending }) : '' }}
        </Text>
        <IconButton
          :label="t('common.clearAll')"
          :size="control"
          variant="ghost"
          tone="neutral"
          :disabled="submitting"
          @click="intake.clear()"
        >
          <Trash2 />
        </IconButton>
      </Inline>
      <ScrollArea
        class="-mx-[calc(var(--hn-focus-ring-width)+var(--hn-focus-ring-offset))] max-h-(--contribute-queue-body)"
      >
        <Stack gap="none" class="px-[calc(var(--hn-focus-ring-width)+var(--hn-focus-ring-offset))]">
          <Entry
            v-for="item in items"
            :key="item.key"
            :item="item"
            :duplicate="plan.duplicates.has(item.key)"
            :locked="submitting"
            @remove="intake.remove(item.key)"
            @pick="intake.pick(item.key, $event)"
            @release="intake.release(item.key)"
            @retry="intake.retry(item.key)"
          />
        </Stack>
      </ScrollArea>
      <Inline
        align="center"
        justify="between"
        gap="sm"
        :wrap="false"
        class="border-t border-line pt-3"
      >
        <FileUpload
          :model-value="[]"
          multiple
          :list="false"
          variant="button"
          class="w-auto"
          accept=".epub,application/epub+zip"
          :aria-label="t('contribute.upload.add')"
          :disabled="submitting"
          @update:model-value="receive"
          @reject="notice = t('contribute.upload.epubOnly')"
        >
          {{ t('contribute.upload.addFile') }}
        </FileUpload>
        <Button :loading="submitting" :disabled="!plan.queue.length" @click="intake.submit()">
          {{ t('contribute.upload.submit', { count: plan.queue.length }) }}
        </Button>
      </Inline>
    </template>
    <Text v-if="notice" :size="caption" tone="muted">{{ notice }}</Text>
  </Stack>
</template>

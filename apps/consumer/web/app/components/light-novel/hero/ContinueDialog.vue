<script setup lang="ts">
  import { Button, Dialog, Progress, Stack, Text } from '@hina-ui/vue'
  import { Play } from '@lucide/vue'

  defineOptions({ name: 'LightNovelHeroContinueDialog' })

  const props = defineProps<{
    workTitle: string
    volumeId: number
    volumeLabel: string
    chapterTitle: string | null
    percentage: number
  }>()
  const visible = defineModel<boolean>('visible', { required: true })

  const { t } = useLocaleText()
  const pct = computed(() => Math.min(100, Math.max(0, props.percentage)))

  function confirm() {
    visible.value = false
    void navigateTo(`/light-novel-volumes/${props.volumeId}/read`, { open: { target: '_blank' } })
  }
</script>

<template>
  <Dialog v-model:open="visible" :title="t('common.continueReading')" size="md">
    <template #content>
      <Stack gap="md">
        <Stack gap="none" class="min-w-0">
          <Text weight="semibold" truncate>{{ volumeLabel }}</Text>
          <Text size="sm" tone="muted" truncate>{{ workTitle }}</Text>
        </Stack>

        <Text v-if="chapterTitle" size="sm" tone="muted">
          <LocaleMessage keypath="lightNovel.continue.lastRead">
            <template #chapter>
              <Text as="span" size="sm" weight="medium">{{ chapterTitle }}</Text>
            </template>
          </LocaleMessage>
        </Text>

        <Progress :value="pct" show-value size="sm" />
      </Stack>
    </template>

    <template #footer="{ close }">
      <Button variant="ghost" tone="neutral" @click="close">{{ t('common.cancel') }}</Button>
      <Button @click="confirm">
        <template #icon>
          <Play />
        </template>
        {{ t('common.continueReading') }}
      </Button>
    </template>
  </Dialog>
</template>

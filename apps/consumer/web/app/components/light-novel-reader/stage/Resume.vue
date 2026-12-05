<script setup lang="ts">
  import { Button, Card, Inline, Text } from '@hina-ui/vue'
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderStageResume' })

  const { resume } = useReader()
  const { offer } = resume
  const { t } = useLocaleText()
</script>

<template>
  <Transition
    enter-active-class="hn-transition ease-(--hn-ease-enter)"
    leave-active-class="hn-transition ease-(--hn-ease-exit)"
    enter-from-class="translate-y-2 opacity-0"
    leave-to-class="translate-y-2 opacity-0"
  >
    <Card
      v-if="offer"
      role="dialog"
      :aria-label="t('lightNovelReader.stage.resume.label')"
      class="absolute inset-x-3 bottom-6 z-20 mx-auto max-w-lg shadow-lg"
    >
      <Inline align="center" gap="md" :wrap="false" class="w-full">
        <Text size="sm" class="min-w-0 flex-1">
          {{
            offer.chapter
              ? t('lightNovelReader.stage.resume.chapter', { chapter: offer.chapter })
              : t('lightNovelReader.stage.resume.position')
          }}
        </Text>
        <Button variant="ghost" tone="neutral" size="sm" class="shrink-0" @click="resume.ignore()">
          {{ t('lightNovelReader.stage.resume.ignore') }}
        </Button>
        <Button size="sm" class="shrink-0" @click="resume.accept()">
          {{ t('common.jump') }}
        </Button>
      </Inline>
    </Card>
  </Transition>
</template>

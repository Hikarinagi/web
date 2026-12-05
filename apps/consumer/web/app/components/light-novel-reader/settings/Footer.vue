<script setup lang="ts">
  import { Button, Inline, Text } from '@hina-ui/vue'
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderSettingsFooter' })

  const { settings, fonts } = useReader()
  const { t } = useLocaleText()

  function reset() {
    settings.reset()
    void fonts.choose('original')
  }
</script>

<template>
  <Inline justify="between" align="center" gap="md" :wrap="false" class="w-full">
    <Text size="xs" tone="faint">{{ t('lightNovelReader.settings.sync') }}</Text>
    <Button variant="ghost" tone="neutral" size="sm" class="shrink-0" @click="reset">
      {{ t('lightNovelReader.restoreDefaults') }}
    </Button>
  </Inline>
</template>

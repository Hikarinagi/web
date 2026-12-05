<script setup lang="ts">
  import { Heading, Inline, Stack } from '@hina-ui/vue'

  defineOptions({ name: 'MangaReaderLoginGate' })

  const props = defineProps<{ mangaId: number }>()

  const { t } = useLocaleText()
  function back() {
    void navigateTo(`/mangas/${props.mangaId}`)
  }
</script>

<template>
  <Stack align="center" justify="center" gap="lg" class="dark h-dvh bg-neutral-950 px-6 text-fg">
    <Heading :level="1" size="lg">{{ t('manga.reader.loginGate') }}</Heading>
    <Inline :wrap="false">
      <Button login-required size="lg">{{ t('common.login') }}</Button>
      <Button variant="soft" tone="neutral" size="lg" @click="back">{{
        t('manga.reader.back')
      }}</Button>
    </Inline>
  </Stack>
</template>

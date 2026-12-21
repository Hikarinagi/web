<script setup lang="ts">
  import { Button as HnButton, Grid, Stack, Text } from '@hina-ui/vue'
  import type { LightNovelPageData } from '~~/server/api/pages/light-novels/[id].get'

  defineOptions({ name: 'LightNovelOutlineList' })
  const props = defineProps<{
    volumeId: number
    chapters: LightNovelPageData['outline'][number]['chapters']
  }>()

  const { t } = useLocaleText()
  const COLLAPSED = 12
  const open = ref(false)
  const read = (index: number) =>
    navigateTo(`/light-novel-volumes/${props.volumeId}/read?toc=${index}`, {
      open: { target: '_blank' },
    })
</script>

<template>
  <Stack gap="sm">
    <Grid :cols="1" class="gap-x-6 gap-y-1 sm:grid-cols-2">
      <Button
        v-for="(chapter, index) in chapters"
        v-show="open || index < COLLAPSED"
        :key="index"
        variant="link"
        tone="neutral"
        size="sm"
        login-required
        class="max-w-full justify-self-start"
        :class="chapter.depth > 1 ? 'pl-4' : undefined"
        @click="read(index)"
      >
        <Text as="span" size="inherit" tone="inherit" weight="inherit" truncate>
          {{ chapter.title }}
        </Text>
      </Button>
    </Grid>
    <HnButton
      v-if="chapters.length > COLLAPSED"
      variant="link"
      size="sm"
      class="self-start"
      @click="open = !open"
    >
      {{ open ? t('common.collapse') : t('common.expand') }}
    </HnButton>
  </Stack>
</template>

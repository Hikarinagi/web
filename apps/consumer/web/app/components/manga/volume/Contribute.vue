<script setup lang="ts">
  import { BookUp } from '@lucide/vue'
  import type { MangaVolumePageData } from '~~/server/api/pages/manga-volumes/[id].get'
  import { getMangaVolumeTitle } from '~/utils/media/manga'

  defineOptions({ name: 'MangaVolumeContribute', inheritAttrs: false })
  const props = withDefaults(
    defineProps<{ volume: MangaVolumePageData['volume']; size?: 'sm' | 'md' | 'lg' }>(),
    { size: 'md' },
  )

  const { t } = useLocaleText()
  const open = ref(false)
  const series = computed(() => ({
    id: props.volume.manga.id,
    title: props.volume.manga.name_cn || props.volume.manga.name,
  }))
  const hint = computed(() =>
    props.volume.volume_number == null
      ? undefined
      : t('common.volumeNumber', { number: props.volume.volume_number }),
  )
</script>

<template>
  <Button v-bind="$attrs" login-required :size="size" @click="open = true">
    <template #icon><BookUp /></template>
    {{ t('manga.volume.contribute') }}
  </Button>
  <ContributeMangaStartDialog
    v-model:open="open"
    :series="series"
    :heading="getMangaVolumeTitle(volume)"
    :hint="hint"
  />
</template>

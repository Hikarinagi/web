<script setup lang="ts">
  import { Select } from '@hina-ui/vue'
  import type { LightNovelPageData } from '~~/server/api/pages/light-novels/[id].get'
  import { getLightNovelVolumeLabel, getLightNovelVolumeTitle } from '~/utils/media/light-novel'

  defineOptions({ name: 'LightNovelOutlineSection' })
  const props = defineProps<{
    outline: LightNovelPageData['outline']
    volumes: LightNovelPageData['volumes']
    progress: LightNovelPageData['progress']
  }>()

  const { t } = useLocaleText()
  const entries = computed(() =>
    props.outline.flatMap(entry => {
      const volume = props.volumes.find(item => item.id === entry.volume_id)
      if (!volume) return []
      const label =
        getLightNovelVolumeLabel({ ...volume, volume_set: null }) ??
        getLightNovelVolumeTitle(volume)
      return [{ ...entry, label }]
    }),
  )
  const options = computed(() =>
    entries.value.map(entry => ({ value: entry.volume_id, label: entry.label })),
  )
  const selected = ref(
    entries.value.find(entry => entry.volume_id === props.progress?.continue_volume_id)
      ?.volume_id ?? entries.value[0]?.volume_id,
  )
</script>

<template>
  <template v-if="entries.length">
    <EntrySectionHead id="outline" :title="t('lightNovel.outline.title')">
      <template #actions>
        <Select
          v-if="entries.length > 1"
          v-model="selected"
          :options="options"
          size="sm"
          :aria-label="t('lightNovel.outline.volume')"
          class="w-40"
        />
      </template>
    </EntrySectionHead>
    <LightNovelOutlineList
      v-for="entry in entries"
      v-show="entry.volume_id === selected"
      :key="entry.volume_id"
      :volume-id="entry.volume_id"
      :chapters="entry.chapters"
    />
  </template>
</template>

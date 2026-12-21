<script setup lang="ts">
  import { Tabs, TabsList, TabsTrigger } from '@hina-ui/vue'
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
      return [{ ...entry, value: String(entry.volume_id), label }]
    }),
  )
  const selected = ref(
    entries.value.find(entry => entry.volume_id === props.progress?.continue_volume_id)?.value ??
      entries.value[0]?.value,
  )
  const count = computed(
    () => entries.value.find(entry => entry.value === selected.value)?.chapters.length,
  )
</script>

<template>
  <template v-if="entries.length">
    <EntrySectionHead id="outline" :title="t('lightNovel.outline.title')" :count="count" />
    <Tabs v-if="entries.length > 1" v-model="selected">
      <TabsList :label="t('lightNovel.outline.volume')">
        <TabsTrigger v-for="entry in entries" :key="entry.value" :value="entry.value">
          {{ entry.label }}
        </TabsTrigger>
      </TabsList>
    </Tabs>
    <LightNovelOutlineList
      v-for="entry in entries"
      v-show="entry.value === selected"
      :key="entry.value"
      :volume-id="entry.volume_id"
      :chapters="entry.chapters"
    />
  </template>
</template>

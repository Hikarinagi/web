<script setup lang="ts">
  import {
    Button,
    Chip,
    FormField,
    Inline,
    SegmentedControl,
    Select,
    Stack,
    Switch,
  } from '@hina-ui/vue'
  import { Hash, ImagePlus } from '@lucide/vue'
  import { useTopics, type TopicOption } from '~/components/topic/useTopics'
  import type { ArticleEditorHost } from '../composables/useArticleEditor'

  defineOptions({ name: 'ArticleEditorPublishForm' })

  const props = defineProps<{ host: ArticleEditorHost }>()

  const {
    cover,
    sectionId,
    topics,
    topicsFull,
    visible,
    allowComment,
    openCoverLibrary,
    removeCover,
    addTopic,
    removeTopic,
    createTopic,
  } = props.host

  const { data: sections, pending: sectionsPending } = useHikariApiData('/api/v3/sections', {
    query: { page: 1, page_size: 50 },
    lazy: true,
  })
  const sectionOptions = computed(() =>
    (sections.value?.items ?? []).map(section => ({ value: section.id, label: section.name })),
  )
  const sectionValue = computed({
    get: () => sectionId.value,
    set: (value: string | number | null | undefined) => {
      sectionId.value = typeof value === 'number' ? value : null
    },
  })

  const topicsOpen = ref(false)
  const {
    query,
    kw,
    busy,
    sections: topicSections,
    canCreate,
    selectedIds,
    ensureLoaded,
  } = useTopics({ selected: () => topics.value, full: () => topicsFull.value })

  watch(topicsOpen, open => {
    if (open) void ensureLoaded()
  })

  function pickTopic(topic: TopicOption) {
    if (selectedIds.value.has(topic.id)) removeTopic(topic.id)
    else addTopic({ id: topic.id, name: topic.name })
  }

  function onCreateTopic() {
    if (!canCreate.value) return
    createTopic(kw.value)
    query.value = ''
  }

  const { t } = useLocaleText()
  const VISIBILITY = [
    { value: 'PUBLIC', label: t('common.visibility.PUBLIC') },
    { value: 'PRIVATE', label: t('common.visibility.PRIVATE') },
  ]
</script>

<template>
  <Stack gap="lg">
    <FormField :label="t('common.cover')">
      <Inline v-if="cover" gap="sm" align="center">
        <HikariImage
          :src="cover"
          alt=""
          class="aspect-8/5 h-12 w-auto shrink-0 overflow-hidden rounded-md border border-line"
          image-class="size-full object-cover"
          :processing="{ q: 70 }"
        />
        <Button variant="outline" size="sm" @click="openCoverLibrary">{{
          t('common.replace')
        }}</Button>
        <Button variant="outline" tone="neutral" size="sm" @click="removeCover">{{
          t('common.remove')
        }}</Button>
      </Inline>
      <Button
        v-else
        variant="outline"
        tone="neutral"
        size="sm"
        class="w-fit border-dashed"
        @click="openCoverLibrary"
      >
        <template #icon><ImagePlus /></template>
        {{ t('article.editor.addCover') }}
      </Button>
    </FormField>

    <FormField :label="t('common.kind.section')">
      <Select
        v-model="sectionValue"
        :options="sectionOptions"
        :disabled="sectionsPending"
        clearable
        :placeholder="t('article.publish.pickSection')"
      />
    </FormField>

    <FormField :label="t('common.kind.topic')">
      <Inline gap="sm" align="center" wrap>
        <Chip v-for="topic in topics" :key="topic.id" removable @remove="removeTopic(topic.id)">
          <template #icon><Hash /></template>
          {{ topic.name }}
        </Chip>

        <TopicPicker
          v-if="!topicsFull"
          v-model:open="topicsOpen"
          v-model:query="query"
          :loading="busy"
          :sections="topicSections"
          :can-create="canCreate"
          :kw="kw"
          :selected="topics"
          :selected-ids="selectedIds"
          @pick="pickTopic"
          @create="onCreateTopic"
          @remove="removeTopic"
        >
          <Button variant="outline" tone="neutral" size="sm" class="border-dashed">
            <template #icon><Hash /></template>
            {{ t('common.kind.topic') }}
          </Button>
        </TopicPicker>
      </Inline>
    </FormField>

    <FormField :label="t('article.publish.visibility')">
      <SegmentedControl v-model="visible" :options="VISIBILITY" size="sm" />
    </FormField>

    <Switch v-model="allowComment" control-placement="end" block>{{
      t('article.publish.allowComment')
    }}</Switch>
  </Stack>
</template>

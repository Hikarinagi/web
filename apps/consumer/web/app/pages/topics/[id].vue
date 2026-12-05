<script setup lang="ts">
  import type { TopicPageData } from '~~/server/api/pages/topics/[id].get'

  defineOptions({ name: 'PageTopicDetail' })
  definePageMeta({ footer: false, container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)
  const { data } = await useHikariApiData<TopicPageData>(`/api/pages/topics/${id}`, { fatal: true })

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: () =>
      data.value ? [`#${data.value.topic.name}`, t('common.kind.topic')] : t('common.kind.topic'),
    description: () =>
      data.value
        ? [data.value.topic.description, t('topics.description', { name: data.value.topic.name })]
        : undefined,
  })
</script>

<template>
  <TopicDetail v-if="data" :initial="data" :topic-id="id" />
</template>

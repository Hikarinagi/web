<script setup lang="ts">
  import { Tabs, TabsList, TabsTrigger } from '@hina-ui/vue'
  import {
    Activity,
    BookOpen,
    FileText,
    GitPullRequest,
    Images,
    Library,
    Star,
    UserRound,
  } from '@lucide/vue'
  import type { Component } from 'vue'
  import { SPACE_TABS, type SpaceTabKey } from '~/features/space/space'

  defineOptions({ name: 'SpaceTabs' })

  const active = defineModel<SpaceTabKey>({ required: true })
  const props = withDefaults(
    defineProps<{ isSelf?: boolean; orientation?: 'horizontal' | 'vertical' }>(),
    { orientation: 'horizontal' },
  )
  const { t } = useLocaleText()

  const ICONS = {
    feed: Activity,
    articles: FileText,
    'my-posts': Images,
    'my-articles': FileText,
    rates: Library,
    collections: Star,
    contributions: GitPullRequest,
    follows: UserRound,
    bookshelf: BookOpen,
  } satisfies Record<SpaceTabKey, Component>

  const visibleTabs = computed(() =>
    SPACE_TABS.filter(tab => {
      if ('selfOnly' in tab && tab.selfOnly) return props.isSelf
      if ('selfHidden' in tab && tab.selfHidden) return !props.isSelf
      return true
    }).map(tab => ({ key: tab.key, label: tab.label, icon: ICONS[tab.key] })),
  )

  function onSelect(value: string | undefined) {
    const next = visibleTabs.value.find(tab => tab.key === value)
    if (next) active.value = next.key
  }
</script>

<template>
  <CommunitySideTabs
    v-if="orientation === 'vertical'"
    :tabs="visibleTabs"
    :active="active"
    :label="t('space.tabs.label')"
    @select="key => (active = key)"
  />
  <Tabs v-else :model-value="active" @update:model-value="onSelect">
    <TabsList :label="t('space.tabs.label')">
      <TabsTrigger v-for="tab in visibleTabs" :key="tab.key" :value="tab.key">
        {{ t(tab.label) }}
      </TabsTrigger>
    </TabsList>
  </Tabs>
</template>

<script setup lang="ts">
  import { Button, Center, Empty, Section, SimpleGrid, Stack } from '@hina-ui/vue'
  import type { ContributePageData } from '~~/server/api/pages/contribute.get'

  const props = defineProps<{
    contributors: ContributePageData['contributors'][keyof ContributePageData['contributors']]
    kind: 'novel' | 'manga'
  }>()

  const { t } = useLocaleText()
  const wall = shallowRef(props.contributors)
  const loading = ref(false)

  watch(
    () => props.contributors,
    value => (wall.value = value),
  )

  async function more() {
    loading.value = true
    try {
      const next = await hikariRequest(
        props.kind === 'novel'
          ? '/api/v3/light-novel-volumes/contributors'
          : '/api/v3/manga-chapters/contributors',
        { query: { page: wall.value.meta.page + 1, page_size: wall.value.meta.page_size } },
      )
      const shown = new Set(wall.value.items.map(item => item.user.id))
      wall.value = {
        items: [...wall.value.items, ...next.items.filter(item => !shown.has(item.user.id))],
        meta: next.meta,
      }
    } finally {
      loading.value = false
    }
  }
</script>

<template>
  <Section :title="t('contribute.contributors.title')">
    <Stack v-if="wall.items.length" gap="lg">
      <SimpleGrid min="6rem" gap="lg">
        <Stack
          v-for="item in wall.items"
          :key="item.user.id"
          gap="xs"
          align="center"
          class="min-w-0 text-center"
        >
          <Avatar :user="item.user" card class="size-16!" />
          <UserName :user="item.user" :handle="false" class="max-w-full justify-center" />
          <UserBadges :user="item.user" />
        </Stack>
      </SimpleGrid>
      <Center v-if="wall.items.length < wall.meta.total_items">
        <Button variant="outline" tone="neutral" :loading="loading" @click="more">
          {{ t('common.loadMore') }}
        </Button>
      </Center>
    </Stack>
    <Empty v-else :title="t('contribute.contributors.empty')" size="sm" />
  </Section>
</template>

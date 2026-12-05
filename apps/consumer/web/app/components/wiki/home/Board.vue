<script setup lang="ts">
  import { Container, Stack } from '@hina-ui/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import type { WorkbenchPageData } from '~~/server/api/pages/create/wiki/index.get'

  defineOptions({ name: 'WikiHomeBoard' })

  defineProps<{ data: WorkbenchPageData }>()
  const { canAny } = useCreatorPermissions()
  const { t } = useLocaleText()
</script>

<template>
  <Container size="lg" class="py-8 max-md:py-4">
    <Stack gap="lg">
      <WikiHomeDrafts />
      <WikiHomeRecent />
      <WikiHomeChanges
        v-if="canAny(WIKI_PERMISSIONS.PATROL)"
        :title="t('wiki.changes.filter.unchecked')"
        :items="data.unchecked.items"
        :total="data.unchecked.meta.total_items"
        filter="unchecked"
        :empty="t('wiki.home.uncheckedEmpty')"
      />
      <WikiHomeChanges
        :title="t('wiki.home.watched')"
        :items="data.watched.items"
        filter="watched"
        :empty="t('wiki.home.watchedEmpty')"
      />
      <WikiHomeChanges
        :title="t('wiki.home.recent')"
        :items="data.recent.items"
        filter="all"
        :empty="t('wiki.home.recentEmpty')"
      />
    </Stack>
  </Container>
</template>

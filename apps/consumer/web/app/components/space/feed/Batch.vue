<script setup lang="ts">
  import { Inline, ScrollArea } from '@hina-ui/vue'
  import { workPath } from '#shared/utils/work'
  import type { FeedStatusItem } from '~/features/feed/feed'

  defineProps<{ item: FeedStatusItem }>()
</script>

<template>
  <ScrollArea direction="horizontal">
    <Inline gap="sm" align="stretch" :wrap="false" class="min-w-max pb-1">
      <WorkCardTrigger
        v-for="work in item.works"
        :key="work.work_ref.id"
        :work-type="work.work_ref.work_type"
        :work-id="work.work_ref.id"
        class="inline-flex shrink-0"
      >
        <NuxtLink :to="workPath(work.work_ref.work_type, work.work_ref.id)">
          <HikariImage
            :src="work.work_ref.cover"
            :alt="work.work_ref.title"
            class="h-15 w-11 rounded bg-inset"
            image-class="size-full object-cover"
            :processing="{ width: 120, height: 164, fit: 'cover', quality: 78 }"
          />
        </NuxtLink>
      </WorkCardTrigger>
    </Inline>
  </ScrollArea>
</template>

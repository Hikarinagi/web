<script setup lang="ts">
  import { Drawer, Inline, Link, Sheet, Stack, Text } from '@hina-ui/vue'
  import { useMediaQuery } from '@vueuse/core'
  import { Star } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { timeFromNow } from '#imports'
  import {
    collectionPath,
    fetchCollectorPage,
    type Collector,
    type CollectorResource,
  } from '~/features/entry/collectors'

  defineOptions({ name: 'EntryCollectorsPeople' })
  const props = defineProps<{ resource: CollectorResource; workId: number }>()
  const open = defineModel<boolean>('open', { required: true })

  const { t } = useLocaleText()
  const narrow = useMediaQuery('(max-width: 767px)')
  const items = ref<Collector[]>([])
  const page = ref(0)
  const loading = ref(false)
  const failed = ref(false)
  const done = ref(false)

  async function load() {
    if (loading.value) return
    loading.value = true
    failed.value = false
    try {
      const next = await fetchCollectorPage(props.resource, props.workId, page.value + 1)
      const seen = new Set(items.value.map(item => item.user.id))
      items.value = [...items.value, ...next.items.filter(item => !seen.has(item.user.id))]
      page.value = next.meta.page
      done.value = next.meta.page >= next.meta.total_pages
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  watch(open, next => {
    if (!next) return
    items.value = []
    page.value = 0
    done.value = false
  })
</script>

<template>
  <component
    :is="narrow ? Sheet : Drawer"
    v-model:open="open"
    :title="t('entry.collectors.people')"
    v-bind="narrow ? {} : { size: 'sm' }"
  >
    <template #content>
      <Stack gap="none">
        <Inline
          v-for="item in items"
          :key="item.user.id"
          gap="md"
          align="center"
          :wrap="false"
          class="border-b border-line py-3 last:border-b-0"
        >
          <Avatar :user="item.user" card class="size-10! shrink-0" />
          <Stack gap="none" class="min-w-0 flex-1">
            <UserName :user="item.user" :handle="false" class="text-sm font-medium" />
            <Inline gap="xs" align="center" :wrap="false" class="min-w-0">
              <Star class="size-3.5 shrink-0 text-muted" aria-hidden="true" />
              <Link
                :as="NuxtLink"
                :to="collectionPath(item.user.id, item.collection.id)"
                tone="neutral"
                class="truncate text-sm text-muted"
              >
                {{ item.collection.name }}
              </Link>
            </Inline>
          </Stack>
          <Text as="span" size="xs" tone="muted" class="shrink-0">
            {{ timeFromNow(item.collected_at) }}
          </Text>
        </Inline>
        <StreamTail
          :loading="loading"
          :failed="failed"
          :done="done"
          :has-items="false"
          @load="load"
        />
      </Stack>
    </template>
  </component>
</template>

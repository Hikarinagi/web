<script setup lang="ts">
  import { Button as HnButton, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { NuxtLink } from '#components'
  import { timeFromNow } from '#imports'
  import {
    collectionPath,
    COLLECTOR_ENTITY,
    fetchCollectors,
    type Collector,
    type CollectorResource,
    type CollectorSummary,
  } from '~/features/entry/collectors'
  import { favoriteSavedKey } from '~/features/favorite/entity'

  defineOptions({ name: 'EntryCollectors' })
  const props = defineProps<{ resource: CollectorResource; workId: number }>()

  const LISTED = 3

  const { t } = useLocaleText()
  const auth = useAuthStore()
  const summary = ref<CollectorSummary | null>(null)
  const open = ref(false)

  async function load() {
    summary.value = await fetchCollectors(props.resource, props.workId).catch(() => summary.value)
  }

  const sentinel = ref<ComponentPublicInstance | null>(null)
  const { stop } = useIntersectionObserver(
    sentinel,
    ([entry]) => {
      if (!entry?.isIntersecting) return
      stop()
      void load()
    },
    { rootMargin: '600px' },
  )

  const saved = useState(favoriteSavedKey(COLLECTOR_ENTITY[props.resource], props.workId), () => 0)
  watch(saved, load)

  const rest = computed(() =>
    summary.value ? summary.value.total - summary.value.folders.length : 0,
  )
  const listed = computed(() => !summary.value?.folders.length && rest.value <= LISTED)
  const nameOf = (person: Collector) =>
    person.user.id === auth.user?.id ? t('entry.collectors.you') : displayName(person.user)
  const line = computed(() => {
    const first = summary.value?.people[0]
    if (!first) return ''
    const params = { name: nameOf(first), count: rest.value - 1 }
    if (!summary.value?.folders.length) return t('entry.collectors.many', params)
    return t(rest.value > 1 ? 'entry.collectors.others' : 'entry.collectors.other', params)
  })
</script>

<template>
  <Stack v-if="!summary" ref="sentinel" gap="none" aria-hidden="true" class="absolute h-px" />
  <Stack v-else-if="summary.total" gap="md">
    <EntrySectionHead
      id="collectors"
      :title="t('common.favorite')"
      :count="summary.total > 1 ? summary.total : undefined"
    >
      <template v-if="summary.total > 1" #actions>
        <HnButton variant="ghost" tone="neutral" size="sm" @click="open = true">
          {{ t('common.viewAll') }}
        </HnButton>
      </template>
    </EntrySectionHead>

    <Stack v-if="summary.folders.length" gap="sm" class="sm:grid sm:grid-cols-2">
      <EntryCollectorsFolder
        v-for="(folder, index) in summary.folders"
        :key="folder.id"
        :folder="folder"
        :class="index > 1 && 'max-sm:hidden'"
      />
    </Stack>

    <Stack v-if="listed" gap="sm">
      <Inline
        v-for="person in summary.people"
        :key="person.user.id"
        gap="sm"
        align="center"
        :wrap="false"
      >
        <Avatar :user="person.user" card class="size-8! shrink-0" />
        <Text size="sm" class="min-w-0">
          <LocaleMessage keypath="entry.collectors.one">
            <template #name>
              <Link
                :as="NuxtLink"
                :to="collectionPath(person.user.id, person.collection.id)"
                tone="neutral"
                class="font-medium"
              >
                {{ nameOf(person) }}
              </Link>
            </template>
          </LocaleMessage>
        </Text>
        <Text as="span" size="sm" tone="muted" class="shrink-0">
          {{ timeFromNow(person.collected_at) }}
        </Text>
      </Inline>
    </Stack>
    <Inline v-else-if="rest" gap="sm" align="center" :wrap="false">
      <AvatarStack :users="summary.people.map(person => person.user)" card />
      <Link as="button" type="button" tone="neutral" class="text-sm" @click="open = true">
        {{ line }}
      </Link>
    </Inline>

    <EntryCollectorsPeople v-model:open="open" :resource="resource" :work-id="workId" />
  </Stack>
</template>

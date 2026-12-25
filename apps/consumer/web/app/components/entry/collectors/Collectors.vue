<script setup lang="ts">
  import { Button as HnButton, Inline, Link, Stack, Text } from '@hina-ui/vue'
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
  const props = defineProps<{
    resource: CollectorResource
    workId: number
    initial: CollectorSummary | null
  }>()

  const LISTED = 3

  const { t } = useLocaleText()
  const auth = useAuthStore()
  const summary = shallowRef(props.initial)
  const open = ref(false)

  watch(
    () => props.initial,
    next => {
      summary.value = next
    },
  )

  const saved = useState(favoriteSavedKey(COLLECTOR_ENTITY[props.resource], props.workId), () => 0)
  watch(saved, async () => {
    summary.value = await fetchCollectors(props.resource, props.workId).catch(() => summary.value)
  })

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
  <Stack v-if="summary?.total" gap="md">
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

    <Stack
      v-if="summary.folders.length"
      gap="sm"
      :class="summary.folders.length > 1 ? 'sm:grid sm:grid-cols-2' : undefined"
    >
      <EntryCollectorsFolder v-for="folder in summary.folders" :key="folder.id" :folder="folder" />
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
      <Link
        as="button"
        type="button"
        tone="neutral"
        class="text-start text-sm"
        @click="open = true"
      >
        {{ line }}
      </Link>
    </Inline>

    <EntryCollectorsPeople v-model:open="open" :resource="resource" :work-id="workId" />
  </Stack>
</template>

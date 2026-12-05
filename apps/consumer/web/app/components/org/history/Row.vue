<script setup lang="ts">
  import { Card, Inline, Ripple, Stack, Text } from '@hina-ui/vue'
  import { Star } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { dateText } from '~/features/entry/date'
  import { creditRoleLabel } from '~/features/entry/labels'
  import { peopleNames } from '~/features/org/display'
  import { KIND_PATHS, today, type OrgWork } from '~/features/org/works'

  defineOptions({ name: 'OrgHistoryRow' })
  const props = defineProps<{ work: OrgWork }>()
  const { t } = useLocaleText()

  const to = computed(() => `/${KIND_PATHS[props.work.kind]}/${props.work.id}`)
  const staff = computed(() =>
    ['ORIGINAL_ART', 'SCENARIO']
      .map(code => ({ label: creditRoleLabel(code), names: peopleNames(props.work, code) }))
      .filter(line => line.names),
  )
  const upcoming = computed(() => Boolean(props.work.date) && props.work.date! > today())
  const dateLabel = computed(() => {
    if (!props.work.date) return t('org.dateUnknown')
    const date = dateText(props.work.date, props.work.precision)
    return upcoming.value ? t('org.releaseOn', { date }) : date
  })
</script>

<template>
  <Card :as="NuxtLink" :to="to" :padded="false" class="hn-state-layer hn-interactive hn-press-lg">
    <Ripple />
    <Inline gap="lg" align="start" :wrap="false" class="p-3">
      <HikariImage
        :src="work.cover"
        :alt="work.title"
        :ratio="7 / 10"
        :processing="{ width: 240, quality: 80, fit: 'cover', format: 'auto' }"
        image-class="object-cover"
        class="w-24 shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-black/5 lg:w-28"
      />
      <Stack gap="xs" class="min-w-0 flex-1 py-0.5">
        <Text size="xs" :tone="upcoming ? 'accent' : 'muted'" class="tabular-nums">
          {{ dateLabel }}
        </Text>
        <Text weight="semibold" class="line-clamp-2 leading-snug">{{ work.title }}</Text>
        <Text v-if="work.original !== work.title" size="xs" tone="muted" truncate lang="ja">
          {{ work.original }}
        </Text>
        <Inline
          v-if="work.rating.average !== null"
          gap="xs"
          align="center"
          :wrap="false"
          class="text-sm tabular-nums"
        >
          <Star class="size-3.5 fill-current text-warning" />
          <Text as="span" size="sm" weight="semibold">{{ work.rating.average.toFixed(1) }}</Text>
          <Text as="span" size="xs" tone="muted">
            {{ t('common.ratedCount', { count: work.rating.count }) }}
          </Text>
        </Inline>
        <Stack gap="none" class="pt-1">
          <Inline
            v-for="line in staff"
            :key="line.label"
            gap="sm"
            align="baseline"
            :wrap="false"
            class="min-w-0"
          >
            <Text as="span" size="xs" tone="muted" class="w-7 shrink-0">{{ line.label }}</Text>
            <Text as="span" size="xs" truncate lang="ja">{{ line.names }}</Text>
          </Inline>
        </Stack>
      </Stack>
    </Inline>
  </Card>
</template>

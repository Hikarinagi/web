<script setup lang="ts">
  import { Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { FollowedKind } from '~/features/entity/follow'
  import { dateText } from '~/features/entry/date'
  import { creditRoleLabel } from '~/features/entry/labels'
  import { contributionDetailPath, type SpaceFollowedPage } from '~/features/space/space'

  defineOptions({ name: 'SpaceTabsFollowsEntityRow' })
  const props = defineProps<{ kind: FollowedKind; entity: SpaceFollowedPage['items'][number] }>()

  const { t } = useLocaleText()
  const path = computed(
    () => `/${props.kind === 'person' ? 'people' : 'producers'}/${props.entity.id}`,
  )
  const release = computed(() => {
    const item = props.entity.release
    return item
      ? {
          ...item,
          to: contributionDetailPath(item.kind, item.id) ?? path.value,
          roles: props.kind === 'person' ? item.codes.map(creditRoleLabel) : [],
          date: dateText(item.released_on, item.precision),
        }
      : null
  })
</script>

<template>
  <Inline gap="md" align="center" :wrap="false" class="border-b border-line py-3 last:border-b-0">
    <Stack gap="xs" class="min-w-0 flex-1">
      <Link :as="NuxtLink" :to="path" tone="neutral" class="truncate font-medium" lang="ja">
        {{ entity.name }}
      </Link>
      <template v-if="release">
        <Inline gap="sm" align="baseline" :wrap="false" class="min-w-0">
          <Link :as="NuxtLink" :to="release.to" tone="neutral" class="min-w-0 truncate text-sm">
            {{ release.title }}
          </Link>
          <Text v-if="release.number" as="span" size="sm" class="shrink-0">
            {{ t('common.volumeNumber', { number: release.number }) }}
          </Text>
        </Inline>
        <Inline gap="none" align="baseline" class="gap-x-3">
          <Text
            as="span"
            size="xs"
            :tone="release.upcoming ? 'accent' : 'muted'"
            :weight="release.upcoming ? 'medium' : 'normal'"
            class="tabular-nums"
          >
            {{ t('space.follows.releaseOn', { date: release.date }) }}
          </Text>
          <Text v-for="role in release.roles" :key="role" as="span" size="xs" tone="muted">
            {{ role }}
          </Text>
        </Inline>
      </template>
      <Text v-else size="xs" tone="muted">{{ t('space.follows.noRelease') }}</Text>
    </Stack>
    <HikariImage
      v-if="release?.cover"
      :src="release.cover"
      alt=""
      :ratio="5 / 7"
      preset="thumbnail"
      class="w-12 shrink-0 rounded-sm bg-inset"
    />
    <EntityFollowButton :kind="kind" :entity-id="entity.id" :name="entity.name" initial />
  </Inline>
</template>

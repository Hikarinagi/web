<script setup lang="ts">
  import { Chip, Inline, Stack } from '@hina-ui/vue'
  import { Building2, UserRound, Users } from '@lucide/vue'
  import type { PaginatorPageInput } from '~/components/ui/paginator/types'
  import { readSpaceRouteQuery } from '~/features/space/route'
  import {
    SPACE_FOLLOW_LISTS,
    SPACE_FOLLOW_PAGE_SIZE,
    type SpaceFollowedPage,
    type SpaceFollowListKey,
    type SpaceFollowPage,
  } from '~/features/space/space'
  import { usePagedList } from '~/features/space/usePagedList'

  defineOptions({ name: 'SpaceTabsFollows' })

  const props = defineProps<{
    userId: number
    isSelf: boolean
    followingCount: number
    followerCount: number
    following: SpaceFollowPage
    followers: SpaceFollowPage
    producers: SpaceFollowedPage | null
    people: SpaceFollowedPage | null
  }>()

  const route = useRoute()
  const router = useRouter()
  const { t } = useLocaleText()

  const users = { path: { id: props.userId } }
  const queryOf = (page: number) => ({ page, page_size: SPACE_FOLLOW_PAGE_SIZE })
  const none: SpaceFollowedPage = {
    items: [],
    meta: { ...queryOf(1), total_items: 0, item_count: 0, total_pages: 0 },
  }
  const following = usePagedList(props.following, page =>
    hikariRequest('/api/v3/user/{id}/following', { ...users, query: queryOf(page) }),
  )
  const followers = usePagedList(props.followers, page =>
    hikariRequest('/api/v3/user/{id}/followers', { ...users, query: queryOf(page) }),
  )
  const producers = usePagedList(props.producers ?? none, page =>
    hikariRequest('/api/v3/user/me/following/producers', { query: queryOf(page) }),
  )
  const people = usePagedList(props.people ?? none, page =>
    hikariRequest('/api/v3/user/me/following/people', { query: queryOf(page) }),
  )
  const lists = { following, producers, people, followers }

  const tabs = computed(() =>
    SPACE_FOLLOW_LISTS.filter(key => props[key]).map(key => ({
      key,
      label: {
        following: t(props.isSelf ? 'space.follows.users' : 'space.follows.following', {
          count: props.followingCount,
        }),
        producers: t('space.follows.producers', { count: producers.list.value.meta.total_items }),
        people: t('space.follows.people', { count: people.list.value.meta.total_items }),
        followers: t('space.follows.followers', { count: props.followerCount }),
      }[key],
    })),
  )
  const initial = readSpaceRouteQuery(route.query).list
  const sub = ref<SpaceFollowListKey>(props[initial] ? initial : 'following')
  const active = computed(() => lists[sub.value])
  const empty = computed(
    () =>
      ({
        following: { icon: Users, text: t('space.follows.empty.following') },
        producers: { icon: Building2, text: t('space.follows.empty.producers') },
        people: { icon: UserRound, text: t('space.follows.empty.people') },
        followers: { icon: Users, text: t('space.follows.empty.followers') },
      })[sub.value],
  )

  function select(key: SpaceFollowListKey) {
    sub.value = key
    const page = lists[key].list.value.meta.page
    void router.replace({
      query: {
        ...route.query,
        list: key === 'following' ? undefined : key,
        page: page > 1 ? page : undefined,
      },
    })
  }

  function onPage(input: PaginatorPageInput) {
    void active.value.loadPage(input)
  }
</script>

<template>
  <Stack gap="md" class="pt-2">
    <Inline gap="sm">
      <Chip
        v-for="tab in tabs"
        :key="tab.key"
        selectable
        :selected="sub === tab.key"
        :tone="sub === tab.key ? 'accent' : 'neutral'"
        @update:selected="select(tab.key)"
      >
        {{ tab.label }}
      </Chip>
    </Inline>

    <Stack v-if="active.list.value.items.length" gap="none" class="relative">
      <template v-if="sub === 'following' || sub === 'followers'">
        <SpaceTabsFollowsUserRow
          v-for="user in lists[sub].list.value.items"
          :key="user.id"
          :user="user"
        />
      </template>
      <template v-else>
        <SpaceTabsFollowsEntityRow
          v-for="entity in lists[sub].list.value.items"
          :key="`${sub}:${entity.id}`"
          :kind="sub === 'people' ? 'person' : 'producer'"
          :entity="entity"
        />
      </template>
      <LoadingOverlay :visible="active.pending.value" />
    </Stack>
    <SpaceEmptyState v-else :icon="empty.icon" :text="empty.text" />
    <Paginator
      v-if="active.list.value.meta.total_items > active.list.value.meta.page_size"
      :meta="active.list.value.meta"
      :loading="active.pending.value"
      route="replace"
      @change="onPage"
    />
  </Stack>
</template>

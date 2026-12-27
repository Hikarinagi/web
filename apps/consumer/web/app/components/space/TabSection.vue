<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { SpacePageData } from '~~/server/api/pages/space/[id].get'
  import type { SpaceTabPageData } from '~~/server/api/pages/space/[id]/tab.get'
  import { readSpaceRouteQuery, spaceTabBffPath } from '~/features/space/route'
  import { SPACE_WIDE_TABS, type SpaceTabKey } from '~/features/space/space'

  defineOptions({ name: 'SpaceTabSection' })

  const props = defineProps<{ userId: number; initial: SpacePageData }>()

  const route = useRoute()
  const router = useRouter()
  const nuxtApp = useNuxtApp()
  const tabPage = shallowRef(toTabPage(props.initial))
  const pendingRoute = shallowRef({ ...readRouteState(), tab: tabPage.value.active_tab })
  const requestUrl = computed(() => spaceTabBffPath(props.userId, pendingRoute.value))
  const {
    data: loadedTab,
    error,
    execute,
  } = useHikariApiData<SpaceTabPageData>(requestUrl, {
    immediate: false,
    watch: false,
  })

  let syncingTabRoute = false
  let requestSeq = 0
  const selectedTab = computed<SpaceTabKey>({
    get: () => tabPage.value.active_tab,
    set: next => {
      void loadTab(next, true)
    },
  })

  watch(
    () => [route.query.tab, route.query.shelf, route.query.view],
    () => {
      if (syncingTabRoute) return
      const next = readRouteState()
      if (next.tab !== tabPage.value.active_tab || !sameShelf(next)) {
        void loadTab(next.tab, false)
      }
    },
  )

  function sameShelf({ tab, shelf, view }: ReturnType<typeof readRouteState>) {
    const { bookshelf, history } = tabPage.value
    if (tab === 'history') return !shelf || shelf === history?.shelf
    if (tab !== 'bookshelf') return true
    return (!shelf || shelf === bookshelf?.shelf) && view === bookshelf?.view
  }

  async function loadTab(next: SpaceTabKey, syncRoute: boolean) {
    if (next === tabPage.value.active_tab && sameShelf({ ...readRouteState(), tab: next })) {
      if (syncRoute) await replaceTab(next)
      return
    }

    const seq = ++requestSeq
    const current = readRouteState()
    pendingRoute.value = syncRoute
      ? {
          ...current,
          page: 1,
          tab: next,
          view: 'going',
          list: 'following',
          work: 'all',
          status: 'all',
        }
      : { ...current, tab: next }
    await nuxtApp.callHook('page:loading:start')
    try {
      await execute()
      if (seq !== requestSeq || error.value || !loadedTab.value) return

      if (syncRoute) await replaceTab(next)
      tabPage.value = loadedTab.value
    } catch {
      /* empty */
    } finally {
      await nuxtApp.callHook('page:loading:end')
    }
  }

  function readRouteState() {
    return readSpaceRouteQuery(route.query)
  }

  async function replaceTab(tab: SpaceTabKey) {
    syncingTabRoute = true
    try {
      await router.replace({
        query: {
          ...route.query,
          page: undefined,
          page_size: undefined,
          list: undefined,
          work: undefined,
          status: undefined,
          view: undefined,
          tab: tab === 'feed' ? undefined : tab,
        },
      })
      await nextTick()
    } finally {
      syncingTabRoute = false
    }
  }

  function toTabPage(data: SpacePageData): SpaceTabPageData {
    return {
      active_tab: data.active_tab,
      is_self: data.is_self,
      feed: data.feed,
      contents: data.contents,
      managed: data.managed,
      rates: data.rates,
      collections: data.collections,
      contributions: data.contributions,
      following: data.following,
      followers: data.followers,
      producers: data.producers,
      people: data.people,
      bookshelf: data.bookshelf,
      history: data.history,
    }
  }
</script>

<template>
  <FeedPageShell :wide="SPACE_WIDE_TABS.has(selectedTab)">
    <template #top>
      <Stack gap="none" class="w-full lg:hidden">
        <SpaceTabs v-model="selectedTab" :is-self="initial.is_self" />
      </Stack>
    </template>
    <template #nav>
      <SpaceTabs v-model="selectedTab" :is-self="initial.is_self" orientation="vertical" />
    </template>

    <SpaceTabContent :user-id="userId" :shell="initial" :page="tabPage" />

    <template #sidebar>
      <SpaceSidebar
        :statistics="initial.statistics"
        :going="initial.going"
        :check-in="initial.check_in"
      />
    </template>
  </FeedPageShell>
</template>

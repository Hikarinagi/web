<script setup lang="ts">
  import { Inline, Stack } from '@hina-ui/vue'
  import type { NavPageData } from '~~/server/api/pages/nav.get'
  import type { HeaderNavItem } from '~/config/site'
  import { navCard } from '~/features/layout/cards'
  import { isCustom, NAV_ICONS, navLinks } from '~/features/layout/nav'
  import { NAV_CUSTOM } from './custom'

  defineOptions({ name: 'LayoutNavPages' })
  const props = defineProps<{ item: HeaderNavItem; data?: NavPageData | null }>()

  const route = useRoute()
  const { t } = useLocaleText()
  const links = computed(() => navLinks(props.item).filter(page => page.to !== props.item.to))
  const custom = computed(() =>
    (props.item.pages ?? []).filter(isCustom).map(page => NAV_CUSTOM[page.custom]),
  )
</script>

<template>
  <Stack gap="md" class="ms-8 me-2 pt-1 pb-4">
    <Inline gap="sm" align="stretch" :wrap="false">
      <LayoutNavTile
        v-for="page in links"
        :key="page.to"
        :to="page.to"
        :label="t(page.label)"
        :icon="data ? NAV_ICONS[page.icon] : undefined"
        :art="navCard(page.to, data).art"
        :active="route.path === page.to"
      />
    </Inline>
    <component
      :is="entry.component"
      v-for="(entry, index) in custom"
      :key="index"
      v-bind="entry.props"
      placement="sidebar"
    />
  </Stack>
</template>

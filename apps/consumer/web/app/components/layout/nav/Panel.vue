<script setup lang="ts">
  import { Inline, Stack } from '@hina-ui/vue'
  import type { NavPageData } from '~~/server/api/pages/nav.get'
  import type { HeaderNavItem } from '~/config/site'
  import { navCard } from '~/features/layout/cards'
  import { isCustom, NAV_ICONS, navLinks } from '~/features/layout/nav'
  import { NAV_CUSTOM } from './custom'

  defineOptions({ name: 'LayoutNavPanel' })
  const props = defineProps<{ item: HeaderNavItem; data?: NavPageData | null }>()

  const route = useRoute()
  const { t } = useLocaleText()
  const cards = computed(() =>
    navLinks(props.item).map(page => ({ page, ...navCard(page.to, props.data) })),
  )
  const custom = computed(() =>
    (props.item.pages ?? []).filter(isCustom).map(page => NAV_CUSTOM[page.custom]),
  )
</script>

<template>
  <Stack gap="sm">
    <Inline gap="sm" align="stretch" :wrap="false">
      <LayoutNavCard
        v-for="{ page, art, note } in cards"
        :key="page.to"
        :to="page.to"
        :label="t(page.label)"
        :note="note ?? t(page.note)"
        :active="route.path === page.to"
      >
        <LayoutNavArt :art="art" :icon="data ? NAV_ICONS[page.icon] : undefined" />
      </LayoutNavCard>
    </Inline>
    <component
      :is="entry.component"
      v-for="(entry, index) in custom"
      :key="index"
      v-bind="entry.props"
      placement="panel"
    />
  </Stack>
</template>

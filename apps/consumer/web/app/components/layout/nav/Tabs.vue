<script setup lang="ts">
  import { Highlight, Inline } from '@hina-ui/vue'
  import { navLinks, navSection } from '~/features/layout/nav'

  defineOptions({ name: 'LayoutNavTabs' })

  const route = useRoute()
  const router = useRouter()
  const items = useHeaderNav()
  const { t } = useLocaleText()
  const section = computed(() => navSection(items.value, route.path))
  const current = computed(() => {
    const { path } = router.currentRoute.value
    return navSection(items.value, path) === section.value ? path : route.path
  })
  const indicator = useId()
</script>

<template>
  <Inline
    v-if="section"
    :key="section.to"
    as="nav"
    gap="xs"
    align="center"
    :wrap="false"
    :aria-label="t('layout.nav.section', { name: t(section.label) })"
    class="absolute inset-x-0 top-(--app-header-height) z-20 h-(--section-tabs-height) px-4 lg:hidden"
  >
    <NuxtLink
      v-for="page in navLinks(section)"
      :key="page.to"
      :to="page.to"
      :aria-current="current === page.to ? 'page' : undefined"
      :class="
        cn(
          'relative isolate flex h-8 hn-interactive items-center rounded-full px-3 text-sm font-medium transition-colors duration-200',
          current === page.to ? 'text-accent-text' : 'text-muted hover:text-fg',
        )
      "
    >
      <Highlight
        v-if="current === page.to"
        :id="indicator"
        axis="x"
        class="absolute inset-0 -z-10 rounded-full bg-accent-soft"
      />
      {{ t(page.label) }}
    </NuxtLink>
  </Inline>
</template>

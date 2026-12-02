<script setup lang="ts">
  import { Flex, NavLink } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { Download, Gift, Package, Shirt } from '@lucide/vue'

  defineOptions({ name: 'MeNav' })

  const route = useRoute()
  const { t } = useLocaleText()

  const items = [
    { label: t('layout.userMenu.decoration'), icon: Shirt, to: '/me/decoration' },
    { label: t('layout.userMenu.items'), icon: Package, to: '/me/items' },
    { label: t('lottery.myPrizes'), icon: Gift, to: '/me/prizes' },
    { label: t('layout.userMenu.downloads'), icon: Download, to: '/me/downloads' },
  ]
</script>

<template>
  <Flex as="nav" gap="xs" class="overflow-x-auto lg:flex-col">
    <NavLink
      v-for="item in items"
      :key="item.to"
      :as="NuxtLink"
      :to="item.to"
      :label="item.label"
      :active="route.path === item.to"
      class="shrink-0"
    >
      <template #icon><component :is="item.icon" /></template>
      {{ item.label }}
    </NavLink>
  </Flex>
</template>

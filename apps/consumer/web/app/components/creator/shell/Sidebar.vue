<script setup lang="ts">
  import { Sidebar } from '@hina-ui/vue'
  import logoUrl from '~/assets/images/creator-wordmark.svg'

  defineOptions({ name: 'CreatorShellSidebar' })

  const { t } = useLocaleText()
</script>

<template>
  <Sidebar :label="t('creator.nav.label')">
    <template #wordmark>
      <NuxtLink to="/create" class="flex items-center" :aria-label="t('common.section.creator')">
        <HikariImage
          :src="logoUrl"
          :alt="t('creator.nav.logo')"
          class="h-8"
          image-class="object-contain object-left pl-2"
          :lazy="false"
          :skeleton="false"
          :preload="{ fetchPriority: 'high' }"
        />
      </NuxtLink>
    </template>

    <CreatorShellSidebarNav />

    <template #footer="{ state }">
      <CreatorShellSidebarUser :state="state" />
    </template>
  </Sidebar>
</template>

<script setup lang="ts">
  import { Inline, Link, Stack, Text } from '@hina-ui/vue'
  import logoUrl from '~/assets/images/wordmark.svg'
  import { SITE_CONFIG } from '~/config/site'

  const year = new Date().getFullYear()
  const { appVersion, buildTime } = useRuntimeConfig().public
  const buildLabel = buildTime ? `Built ${buildTime}` : 'Local build'
  const changelogOpen = ref(false)
</script>

<template>
  <Stack as="footer" gap="xs" class="border-t border-line px-1 pt-2">
    <Inline gap="sm" align="center" justify="between" :wrap="false">
      <NuxtLink to="/" :aria-label="SITE_CONFIG.name" class="w-fit">
        <HikariImage
          :src="logoUrl"
          :alt="SITE_CONFIG.name"
          class="aspect-792/191 h-5"
          image-class="object-contain"
          :skeleton="false"
        />
      </NuxtLink>
      <LayoutFooterSocial size="sm" />
    </Inline>
    <Inline gap="none" align="baseline" class="gap-x-2 text-xs leading-relaxed">
      <Text as="span" size="xs" tone="muted">© {{ year }} {{ SITE_CONFIG.name }}</Text>
      <Text as="span" size="xs" tone="muted">Some Rights Reserved</Text>
      <Link
        v-tooltip="buildLabel"
        as="button"
        type="button"
        tone="neutral"
        class="tabular-nums"
        @click="changelogOpen = true"
      >
        {{ appVersion }}
      </Link>
    </Inline>

    <ChangelogDialog v-model:visible="changelogOpen" />
  </Stack>
</template>

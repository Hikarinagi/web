<script setup lang="ts">
  import { Button, Heading, Inline, Stack } from '@hina-ui/vue'
  import { NuxtLink } from '#components'

  defineOptions({ name: 'DevelopersConsoleShellPage' })
  definePageMeta({ middleware: 'auth' })

  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="lg" class="py-8">
    <Inline gap="md" align="end" justify="between" wrap>
      <Heading :level="1" size="2xl">{{ t('developers.console.title') }}</Heading>
      <Button :as="NuxtLink" to="/developers/guide" variant="outline" tone="neutral">
        {{ t('developers.console.docs') }}
      </Button>
    </Inline>
    <NuxtPage />
  </Stack>
</template>

<script setup lang="ts">
  import { Center, Spinner, Stack, Text } from '@hina-ui/vue'
  import { isCapEndpoint } from '~/features/challenge/endpoint'

  defineOptions({ name: 'ChallengeSolver' })

  const props = defineProps<{ endpoint: string }>()

  const { t } = useLocaleText()
  const detached = ref(false)

  onMounted(async () => {
    const channel = window.HikariChallenge
    if (!channel) {
      detached.value = true
      return
    }
    channel.postMessage(JSON.stringify(await solve()))
  })

  async function solve(): Promise<{ token: string } | { error: string }> {
    if (!isCapEndpoint(props.endpoint, window.location.origin)) {
      return { error: 'endpoint not allowed' }
    }
    try {
      const { solveCap } = await import('~/utils/api/cap')
      return { token: await solveCap(props.endpoint) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }
</script>

<template>
  <Center as="main" class="min-h-dvh p-4">
    <Text v-if="detached" as="p" size="sm" tone="muted">{{ t('challenge.appOnly') }}</Text>
    <Stack v-else gap="sm" align="center">
      <Spinner size="lg" class="text-accent" />
      <Text as="p" size="sm" tone="muted">{{ t('challenge.verifying') }}</Text>
    </Stack>
  </Center>
</template>

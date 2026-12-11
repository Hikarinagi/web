<script setup lang="ts">
  import { Flex, Heading, Inline, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'DeveloperLandingHero' })

  const { t } = useLocaleText()
  const TITLE = 'Code Together'

  const typed = ref('')
  const typing = ref(false)
  const reducedMotion = usePreferredReducedMotion()

  let timer: ReturnType<typeof setTimeout> | undefined

  function typeNext(index: number) {
    if (index > TITLE.length) {
      typing.value = false
      return
    }
    typed.value = TITLE.slice(0, index)
    const pause = Math.random() < 0.1 ? 120 : 0
    timer = setTimeout(() => typeNext(index + 1), 35 + Math.random() * 70 + pause)
  }

  onMounted(() => {
    if (reducedMotion.value === 'reduce') {
      typed.value = TITLE
      return
    }
    typing.value = true
    timer = setTimeout(() => typeNext(1), 250)
  })

  onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <Stack as="section" gap="none" class="relative overflow-hidden border-b border-line">
    <Stack gap="none" class="hero-grid absolute inset-0" aria-hidden="true" />

    <Flex
      direction="col"
      justify="center"
      gap="none"
      class="relative z-10 box-content min-h-[calc(360px+var(--app-header-height))] px-6 pt-[calc(var(--app-header-height)+48px)] pb-16"
    >
      <Flex
        direction="col"
        gap="none"
        class="mx-auto w-full max-w-app gap-12 lg:flex-row lg:items-center lg:gap-16"
      >
        <Stack gap="none" align="start" class="max-w-xl flex-1 gap-5">
          <Heading
            :level="1"
            :aria-label="TITLE"
            class="font-mono text-5xl font-extrabold tracking-tight lg:text-6xl"
          >
            <Text as="span" size="inherit" tone="inherit" weight="inherit" aria-hidden="true">
              {{ typed }}
            </Text>
            <Text
              as="span"
              size="inherit"
              tone="inherit"
              weight="inherit"
              aria-hidden="true"
              :class="cn('text-accent', !typing && 'hero-caret')"
            >
              {{ '_' }}
            </Text>
          </Heading>

          <Text as="p" size="lg" tone="muted">{{ t('developer.landing.subtitle') }}</Text>

          <Inline gap="md" align="center">
            <Button :as="NuxtLink" to="/developers/guide">{{ t('developer.landing.docs') }}</Button>
            <Button
              login-required
              variant="outline"
              tone="neutral"
              @click="navigateTo('/developers/console')"
            >
              {{ t('developer.landing.console') }}
            </Button>
          </Inline>
        </Stack>

        <Stack gap="none" class="w-full max-w-xl min-w-0 flex-1">
          <DeveloperLandingHeroTerminal />
        </Stack>
      </Flex>
    </Flex>
  </Stack>
</template>

<style scoped>
  .hero-grid {
    background-image:
      linear-gradient(to right, rgba(15, 23, 42, 0.05) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(15, 23, 42, 0.05) 1px, transparent 1px);
    background-size: 32px 32px;
    mask-image: radial-gradient(ellipse 80% 80% at 50% 40%, black 30%, transparent 100%);
  }

  .dark .hero-grid {
    background-image:
      linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px);
  }

  .hero-caret {
    animation: hero-caret-blink 1.1s steps(2, jump-none) infinite;
  }

  @keyframes hero-caret-blink {
    0% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>

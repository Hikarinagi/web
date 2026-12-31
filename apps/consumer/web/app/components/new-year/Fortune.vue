<script setup lang="ts">
  import { Card, CloseButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { ArrowUpRight } from '@lucide/vue'
  import { AnimatePresence, motion } from 'motion-v'
  import '~/assets/css/new-year.css'
  import paperUrl from '~/assets/images/new-year/fortune-slip.webp'
  import { getFortuneHost } from '~/features/mascot/config'
  import { isLastFortuneDay } from '~/features/new-year/calendar'
  import { siteNow } from '~/features/new-year/clock'
  import { useFortune } from '~/features/new-year/composables/useFortune'
  import { TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'NewYearFortune' })

  const props = defineProps<{ visible: boolean }>()

  const store = useMascotStore()
  const { open, fortune } = useFortune()
  const { t } = useLocaleText()

  const slip = computed(() =>
    props.visible && open.value && store.character === getFortuneHost()?.id ? fortune.value : null,
  )
  const tomorrow = computed(() => slip.value !== null && !isLastFortuneDay(siteNow()))

  onKeyStroke('Escape', () => (open.value = false))
</script>

<template>
  <AnimatePresence>
    <motion.div
      v-if="slip"
      class="pointer-events-auto absolute bottom-3 w-80 drop-shadow-xl"
      :class="store.dockSide === 'left' ? 'left-full ml-12' : 'right-full mr-12'"
      :initial="{ opacity: 0, y: 24 }"
      :animate="{ opacity: 1, y: 0 }"
      :exit="{ opacity: 0, y: 12 }"
      :transition="TRANSITION"
    >
      <Stack
        gap="sm"
        role="dialog"
        :aria-label="t('newYear.fortune.title')"
        class="new-year-serif relative aspect-2/3 bg-contain bg-center bg-no-repeat px-9 pt-16 text-fortune-ink"
        :style="{ backgroundImage: `url(${paperUrl})` }"
      >
        <CloseButton
          size="xs"
          class="absolute top-8 right-6 z-10 text-fortune-ink"
          @click="open = false"
        />

        <Inline
          justify="center"
          align="start"
          gap="lg"
          :wrap="false"
          class="new-year-brush h-64 shrink-0"
        >
          <Text
            size="lg"
            class="h-full leading-loose whitespace-pre-line text-inherit [writing-mode:vertical-rl]"
          >
            {{ t(`newYear.fortune.verse.${slip.verse}`) }}
          </Text>
          <Text class="text-7xl leading-none text-fortune-seal [writing-mode:vertical-rl]">
            {{ t(`newYear.fortune.level.${slip.level}`) }}
          </Text>
        </Inline>

        <Inline align="center" gap="sm" :wrap="false" class="group relative pr-4">
          <Card :padded="false" class="aspect-2/3 w-14 shrink-0 shadow-none">
            <HikariImage
              :src="slip.work.cover"
              :alt="slip.work.title"
              class="size-full"
              image-class="object-cover object-top"
            />
          </Card>
          <Stack gap="xs" class="min-w-0 flex-1">
            <Text size="xs" weight="bold" class="text-inherit opacity-70">
              {{ t(`newYear.fortune.suited.${slip.work.kind}`) }}
            </Text>
            <NuxtLink
              :to="slip.work.path"
              class="line-clamp-2 text-sm font-bold group-hover:underline after:absolute after:inset-0"
            >
              {{ slip.work.title }}
            </NuxtLink>
          </Stack>
          <ArrowUpRight class="size-4 shrink-0 opacity-70" aria-hidden="true" />
        </Inline>

        <Text v-if="tomorrow" size="xs" weight="bold" class="text-inherit opacity-70">
          {{ t('newYear.fortune.tomorrow') }}
        </Text>
      </Stack>
    </motion.div>
  </AnimatePresence>
</template>

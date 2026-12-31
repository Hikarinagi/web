<script setup lang="ts">
  import { Center, Inline, Stack, Text } from '@hina-ui/vue'
  import { AnimatePresence, motion } from 'motion-v'
  import type { MascotDockSide } from '~/features/mascot/bus'
  import { getEntry, getEntryMeta } from '~/features/mascot/config'
  import { TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'MascotCountdownBubble' })

  const props = defineProps<{
    character: string
    seconds: number | null
    year: number
    dockSide: MascotDockSide
  }>()

  const { t } = useLocaleText()

  const speakerName = computed(() => {
    const key = getEntryMeta(getEntry(props.character)).shortNameKey
    return key ? t(key) : props.character
  })
</script>

<template>
  <AnimatePresence>
    <motion.div
      v-if="seconds !== null"
      class="absolute inset-x-0 bottom-0 pt-3"
      :initial="{ opacity: 0, y: 8, scale: 0.96 }"
      :animate="{ opacity: 1, y: 0, scale: 1 }"
      :exit="{ opacity: 0, y: 6, scale: 0.96 }"
      :transition="TRANSITION"
    >
      <Stack
        gap="none"
        role="timer"
        class="hikari-mascot-vn-box px-3.5 pt-3.5 pb-2.5"
        :data-character="character"
        :data-dock="dockSide"
      >
        <Inline as="span" gap="xs" align="center" :wrap="false" class="hikari-mascot-vn-plate">
          <Center class="hikari-mascot-vn-emblem" aria-hidden="true" />
          <Text as="span" size="xs" weight="semibold" class="text-inherit">
            {{ t('mascot.speech.speaker', { name: speakerName }) }}
          </Text>
        </Inline>

        <Text size="sm" class="relative z-1 text-center text-inherit">
          {{ t('mascot.countdown.label', { year }) }}
        </Text>
        <Center class="relative z-1 h-14">
          <AnimatePresence mode="popLayout">
            <motion.div
              :key="seconds"
              :initial="{ opacity: 0, scale: 1.5 }"
              :animate="{ opacity: 1, scale: 1 }"
              :exit="{ opacity: 0, scale: 0.7 }"
              :transition="TRANSITION"
            >
              <Text as="span" weight="bold" class="text-5xl text-inherit tabular-nums">
                {{ seconds }}
              </Text>
            </motion.div>
          </AnimatePresence>
        </Center>
      </Stack>
    </motion.div>
  </AnimatePresence>
</template>

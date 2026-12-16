<script setup lang="ts">
  import { Button, Center, CloseButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { ArrowUpRight } from '@lucide/vue'
  import { motion } from 'motion-v'
  import type { MascotDockSide, MascotSpeechAction } from '~/features/mascot/bus'
  import { getEntry, getEntryMeta } from '~/features/mascot/config'
  import type { MascotSpeechState } from '~/stores/mascot'
  import { TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'MascotSpeechBubble' })

  const props = defineProps<{
    speech: MascotSpeechState
    fullText: string
    revealedLength: number
    dockSide: MascotDockSide
  }>()

  const emit = defineEmits<{
    close: []
    action: [action: MascotSpeechAction]
    hoverChange: [hovered: boolean]
  }>()

  const { t } = useLocaleText()

  const entryMeta = computed(() => getEntryMeta(getEntry(props.speech.character)))

  const speakerName = computed(() =>
    entryMeta.value.shortNameKey ? t(entryMeta.value.shortNameKey) : props.speech.character,
  )

  const actionTone = computed(() => entryMeta.value.actionTone ?? 'neutral')

  const visibleText = computed(() => {
    const end = Math.max(0, Math.min(props.fullText.length, props.revealedLength))
    return props.fullText.slice(0, end)
  })

  const isDone = computed(
    () => props.fullText.length > 0 && props.revealedLength >= props.fullText.length,
  )

  const quotedText = computed(() =>
    isDone.value
      ? t('mascot.speech.quoteDone', { text: visibleText.value })
      : t('mascot.speech.quoteTyping', { text: visibleText.value }),
  )

  const quotedHead = computed(() =>
    isDone.value
      ? quotedText.value.length > 3
        ? quotedText.value.slice(0, -3)
        : ''
      : quotedText.value,
  )

  const quotedTail = computed(() => (isDone.value ? quotedText.value.slice(-3) : ''))

  onBeforeUnmount(() => {
    emit('hoverChange', false)
  })
</script>

<template>
  <motion.div
    :key="speech.id"
    class="w-72 max-w-full overflow-visible pt-3"
    :class="dockSide === 'right' ? 'self-end' : 'self-start'"
    :initial="{ opacity: 0, y: 8, scale: 0.96 }"
    :animate="{ opacity: 1, y: 0, scale: 1 }"
    :exit="{ opacity: 0, y: 6, scale: 0.96 }"
    :transition="TRANSITION"
  >
    <Stack
      gap="none"
      class="hikari-mascot-vn-box pointer-events-auto px-3.5 pt-3.5 pb-2.5"
      :data-character="speech.character"
      :data-dock="dockSide"
      @pointerenter="emit('hoverChange', true)"
      @pointerleave="emit('hoverChange', false)"
    >
      <Inline as="span" gap="xs" align="center" :wrap="false" class="hikari-mascot-vn-plate">
        <Center class="hikari-mascot-vn-emblem" aria-hidden="true" />
        <Text as="span" size="xs" weight="semibold" class="text-inherit">
          {{ t('mascot.speech.speaker', { name: speakerName }) }}
        </Text>
      </Inline>

      <CloseButton
        size="xs"
        :label="t('mascot.speech.close')"
        class="absolute top-2 right-2 z-10"
        @click="emit('close')"
      />

      <Text as="p" size="sm" class="relative z-1 pr-5 leading-relaxed text-inherit">
        {{ quotedHead
        }}<Text as="span" size="sm" class="whitespace-nowrap text-inherit"
          >{{ quotedTail
          }}<Text
            v-if="isDone"
            as="span"
            size="sm"
            class="hikari-mascot-vn-cursor"
            aria-hidden="true"
        /></Text>
      </Text>

      <Inline v-if="speech.action" justify="end" class="relative z-1 mt-1">
        <Button
          size="xs"
          variant="soft"
          :tone="actionTone"
          pill
          @click="emit('action', speech.action)"
        >
          {{ t(speech.action.labelKey) }}
          <template #trailing>
            <ArrowUpRight aria-hidden="true" />
          </template>
        </Button>
      </Inline>
    </Stack>
  </motion.div>
</template>

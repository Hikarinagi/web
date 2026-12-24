<script setup lang="ts">
  import { Flex, Stack, Text } from '@hina-ui/vue'
  import { weekdayLabel } from '~/features/landing/labels'
  import type { HikariImageSource } from '~/utils/media/image'

  defineOptions({ name: 'LayoutNavArtCalendar' })
  const props = defineProps<{ date: string; covers: HikariImageSource[]; compact?: boolean }>()

  const { t } = useLocaleText()
  const parts = computed(() => props.date.split('-').map(Number))
</script>

<template>
  <Flex
    align="start"
    justify="between"
    :class="cn('absolute inset-0', compact ? 'gap-2 px-2.5' : 'gap-3 px-3 pt-3')"
  >
    <Stack gap="none" :class="compact ? 'self-center' : undefined">
      <Text size="xs" weight="medium" class="leading-tight text-accent-text">
        {{ t('galgame.calendar.month', { month: parts[1] }) }}
      </Text>
      <Text
        :class="cn('leading-none font-bold tabular-nums', compact ? 'text-2xl' : 'pt-0.5 text-4xl')"
      >
        {{ parts[2] }}
      </Text>
      <Text v-if="!compact" size="xs" tone="muted" class="pt-1.5">{{ weekdayLabel(date) }}</Text>
    </Stack>
    <HikariImage
      v-if="covers[0]"
      :src="covers[0]"
      alt=""
      :lazy="false"
      :ratio="2 / 3"
      :processing="{ width: 180, quality: 82, fit: 'cover' }"
      :class="cn('shrink-0 overflow-hidden rounded-t-md bg-inset', compact ? 'mt-2.5 w-8' : 'w-19')"
      image-class="object-cover object-top"
    />
  </Flex>
</template>

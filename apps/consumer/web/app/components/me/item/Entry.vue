<script setup lang="ts">
  import { Button, Center, Divider, Image, Inline, Panel, Stack, Text } from '@hina-ui/vue'
  import { SparklesIcon } from '@lucide/vue'

  const props = withDefaults(
    defineProps<{
      name: string
      image?: string
      description: string
      available?: number
      purchased?: number
      limit?: number
      price: number
      action: string
      validity: string
      unit?: string
    }>(),
    {
      image: undefined,
      available: undefined,
      purchased: undefined,
      limit: undefined,
      unit: undefined,
    },
  )

  defineEmits<{ purchase: [] }>()

  const { t } = useLocaleText()
  const unitLabel = computed(() => props.unit ?? t('me.item.unit'))

  const soldOut = computed(
    () =>
      props.limit !== undefined && props.purchased !== undefined && props.purchased >= props.limit,
  )
</script>

<template>
  <Panel :title="name">
    <template #actions>
      <Button
        v-tooltip="soldOut ? t('me.item.soldOutHint', { action }) : undefined"
        :disabled="soldOut"
        @click="$emit('purchase')"
      >
        <template v-if="soldOut">{{ t('me.item.soldOut') }}</template>
        <template v-else>
          {{ action }}
          <HikariPoint class="size-3.5" aria-hidden="true" />
          {{ price }}
        </template>
      </Button>
    </template>

    <Inline gap="lg" align="start" :wrap="false">
      <Image
        v-if="image"
        :src="image"
        :alt="name"
        fit="contain"
        :lazy="false"
        :skeleton="false"
        :draggable="false"
        class="h-28 w-20 shrink-0"
        image-class="select-none"
      />
      <Center v-else class="h-28 w-20 shrink-0 rounded-xl bg-accent-soft text-accent-text">
        <SparklesIcon class="size-8" aria-hidden="true" />
      </Center>
      <Stack gap="md" class="min-w-0 flex-1">
        <Stack gap="xs">
          <Inline gap="xs" align="center">
            <Text size="sm">{{ description }}</Text>
            <slot name="description-extra" />
          </Inline>
          <Inline gap="md" class="gap-y-1">
            <Text v-if="available !== undefined" as="span" size="xs" tone="muted">
              {{ t('me.item.held', { count: available, unit: unitLabel }) }}
            </Text>
            <Text v-if="purchased !== undefined" as="span" size="xs" tone="muted">
              {{
                limit !== undefined
                  ? t('me.item.purchasedWithLimit', { action, purchased, limit, unit: unitLabel })
                  : t('me.item.purchased', { action, purchased, unit: unitLabel })
              }}
            </Text>
            <Text as="span" size="xs" tone="muted">{{ validity }}</Text>
          </Inline>
        </Stack>

        <template v-if="$slots.default">
          <Divider />
          <slot />
        </template>
      </Stack>
    </Inline>
  </Panel>
</template>

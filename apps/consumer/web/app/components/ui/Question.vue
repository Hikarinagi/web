<script setup lang="ts">
  import { Button, Dialog, Text } from '@hina-ui/vue'
  import { CircleQuestionMark } from '@lucide/vue'
  import type { PropType } from 'vue'

  defineOptions({ name: 'UiQuestion', inheritAttrs: false })

  const props = defineProps({
    title: {
      type: String,
      default: undefined,
    },
    ariaLabel: {
      type: String,
      default: undefined,
    },
    tooltip: {
      type: null as unknown as PropType<string | false | null | undefined>,
      default: undefined,
      validator: (value: unknown) =>
        typeof value === 'string' || value === false || value === null || value === undefined,
    },
    size: {
      type: String as PropType<'sm' | 'md' | 'lg'>,
      default: 'sm',
    },
    showDialog: {
      type: Boolean,
      default: true,
    },
  })

  const { t } = useLocaleText()
  const titleText = computed(() => props.title ?? t('common.explanation'))
  const ariaLabelText = computed(() => props.ariaLabel ?? t('ui.question.ariaLabel'))
  const visible = ref(false)
  onDeactivated(() => {
    visible.value = false
  })
  const tooltip = computed(() => {
    if (props.tooltip === false || props.tooltip === null) return null
    return (props.tooltip ?? titleText.value) || null
  })

  const handleClick = () => {
    if (props.showDialog) visible.value = true
  }
</script>

<template>
  <Button
    v-tooltip="tooltip"
    v-bind="$attrs"
    variant="ghost"
    tone="neutral"
    size="sm"
    icon-only
    pill
    class="size-5"
    :aria-label="ariaLabelText"
    @click="handleClick"
  >
    <CircleQuestionMark />
  </Button>

  <Dialog v-model:open="visible" :title="titleText" :size="size">
    <template #content>
      <Text as="div" tone="muted" size="sm" class="leading-6">
        <slot />
      </Text>
    </template>
  </Dialog>
</template>

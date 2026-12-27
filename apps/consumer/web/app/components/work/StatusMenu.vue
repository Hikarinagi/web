<script setup lang="ts">
  import {
    DisclosureIcon,
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuItem,
    DropdownMenuSeparator,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { Check, Plus, RotateCcw } from '@lucide/vue'
  import type { Component } from 'vue'

  export interface WorkStatusOption {
    value: string
    label: string
    sub: string
    icon: Component
  }

  const props = defineProps<{
    status: string | null
    options: WorkStatusOption[]
    statusPrivate?: boolean
    busy?: boolean
    tone?: 'accent' | 'neutral'
    size?: 'sm' | 'md' | 'lg'
    short?: boolean
  }>()
  const emit = defineEmits<{
    select: [value: string, statusPrivate: boolean]
    clear: []
    privacy: [value: boolean]
  }>()

  defineOptions({ name: 'WorkStatusMenu', inheritAttrs: false })

  const { confirm } = useHikariConfirm()
  const { t } = useLocaleText()
  const current = computed(() => props.options.find(o => o.value === props.status) ?? null)

  const intendedPrivate = ref(false)
  const isPrivate = computed(() =>
    props.status ? (props.statusPrivate ?? false) : intendedPrivate.value,
  )

  function setPrivate(value: boolean) {
    if (props.status) emit('privacy', value)
    else intendedPrivate.value = value
  }
  function pick(value: string) {
    if (value !== props.status) emit('select', value, isPrivate.value)
  }
  function onClear() {
    confirm({
      title: t('work.status.remove'),
      description: t('work.status.removeAsk'),
      confirmText: t('common.remove'),
      cancelText: t('common.thinkAgain'),
      tone: 'danger',
      onConfirm: () => {
        intendedPrivate.value = false
        emit('clear')
      },
    })
  }
</script>

<template>
  <DropdownMenu :label="t('work.status.mark')" align="start" class="w-56">
    <Button
      v-bind="$attrs"
      login-required
      :loading="busy"
      :size="size"
      :variant="status ? 'soft' : tone === 'neutral' ? 'outline' : 'solid'"
      :tone="tone === 'neutral' ? 'neutral' : 'accent'"
    >
      <template #icon>
        <component :is="current ? current.icon : Plus" />
      </template>
      {{ current?.label ?? t(short ? 'work.status.markShort' : 'work.status.mark') }}
      <template #trailing>
        <DisclosureIcon class="opacity-70" />
      </template>
    </Button>

    <template #content>
      <DropdownMenuItem v-for="opt in options" :key="opt.value" @select="pick(opt.value)">
        <template #icon>
          <component :is="opt.icon" />
        </template>
        <Stack gap="none">
          <Text as="span" size="sm" weight="medium">{{ opt.label }}</Text>
          <Text as="span" size="xs" tone="muted">{{ opt.sub }}</Text>
        </Stack>
        <template v-if="opt.value === status" #trailing>
          <Check />
        </template>
      </DropdownMenuItem>

      <DropdownMenuSeparator />

      <DropdownMenuCheckboxItem :checked="isPrivate" :disabled="busy" @update:checked="setPrivate">
        {{ t('work.status.private') }}
      </DropdownMenuCheckboxItem>

      <DropdownMenuItem v-if="status" @select="onClear">
        <template #icon>
          <RotateCcw />
        </template>
        {{ t('work.status.remove') }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

<script setup lang="ts">
  import { Button, DropdownMenu, DropdownMenuItem, IconButton, toast } from '@hina-ui/vue'
  import { Check, Copy, Share2 } from '@lucide/vue'
  import { useClipboard } from '@vueuse/core'

  defineOptions({ name: 'ShareButton', inheritAttrs: false })

  const props = withDefaults(
    defineProps<{
      to?: string
      url?: string
      copyLabel?: string
      ariaLabel?: string
      tooltip?: string | null
    }>(),
    {
      to: undefined,
      url: undefined,
      copyLabel: undefined,
      ariaLabel: undefined,
      tooltip: null,
    },
  )

  const { t } = useLocaleText()
  const copyText = computed(() => props.copyLabel ?? t('common.copyLink'))
  const ariaText = computed(() => props.ariaLabel ?? t('common.share'))
  const route = useRoute()
  const { copy, copied, isSupported } = useClipboard({ legacy: true })

  function shareUrl() {
    const raw = props.url || props.to || route.fullPath
    if (!import.meta.client) return raw
    return new URL(raw, window.location.origin).toString()
  }

  async function copyLink() {
    if (!isSupported.value) {
      toast.danger(t('ui.share.failed'))
      return
    }

    await copy(shareUrl())
    toast.success(t('common.linkCopied'))
  }
</script>

<template>
  <DropdownMenu :label="ariaText" align="end">
    <Button v-if="$slots.default" v-bind="$attrs" :aria-label="ariaText">
      <slot />
    </Button>
    <IconButton v-else v-bind="$attrs" :label="tooltip ?? ariaText" side="bottom">
      <Share2 />
    </IconButton>

    <template #content>
      <DropdownMenuItem @select="copyLink">
        <template #icon>
          <Check v-if="copied" />
          <Copy v-else />
        </template>
        {{ copyText }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

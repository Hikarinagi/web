<script setup lang="ts">
  import { Button, Dialog, Stack } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { useDownloadDialog } from '~/features/download/useDownloadDialog'

  defineOptions({ name: 'DownloadDialog' })

  const props = defineProps<{
    flow: ReturnType<typeof useDownloadDialog>
    title: string
    unit: string
  }>()
  const slots = useSlots()
  const { open, quote, quoting, creating, purchasing, run, blocked, needsCard, canStart } =
    props.flow

  const { t } = useLocaleText()
  const busy = computed(() => creating.value || purchasing.value)
  const saving = computed(() => run.value?.state === 'saving' || run.value?.state === 'preparing')
  const primary = computed(() => {
    if (needsCard.value) return t('download.card.purchase')
    return props.flow.sink.value === 'fs'
      ? t('download.dialog.saveToFolder')
      : t('download.dialog.saveToDevice')
  })
</script>

<template>
  <Dialog
    v-model:open="open"
    :title="t('download.dialog.title')"
    :description="title"
    :size="slots.default ? 'lg' : 'sm'"
    :locked="busy"
  >
    <template #content>
      <DownloadRun v-if="run" :run="run" />
      <Stack v-else gap="lg">
        <slot />
        <DownloadQuote :quote="quote" :quoting="quoting" :blocked="blocked" :unit="unit" />
      </Stack>
    </template>
    <template #footer>
      <template v-if="run">
        <Button :as="NuxtLink" to="/me/downloads" variant="ghost" tone="neutral">
          {{ t('download.dialog.center') }}
        </Button>
        <Button v-if="saving" variant="ghost" tone="neutral" @click="flow.pause()">
          {{ t('download.action.pause') }}
        </Button>
        <Button v-else-if="run.state === 'paused' || run.state === 'error'" @click="flow.resume()">
          {{ t('download.action.resume') }}
        </Button>
        <Button v-if="saving" @click="flow.background()">
          {{ t('download.dialog.background') }}
        </Button>
        <Button v-else-if="run.state === 'done'" @click="flow.background()">
          {{ t('common.done') }}
        </Button>
      </template>
      <template v-else>
        <Button variant="ghost" tone="neutral" :disabled="busy" @click="open = false">
          {{ t('common.cancel') }}
        </Button>
        <Button
          :disabled="!needsCard && !canStart"
          :loading="busy"
          class="min-w-30"
          @click="flow.save()"
        >
          {{ primary }}
        </Button>
      </template>
    </template>
  </Dialog>
</template>

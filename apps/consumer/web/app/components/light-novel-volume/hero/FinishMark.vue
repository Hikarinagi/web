<script setup lang="ts">
  import { Button, DropdownMenu, DropdownMenuItem, toast } from '@hina-ui/vue'
  import { ChevronDown } from '@lucide/vue'
  import type { LightNovelVolumePageData } from '~~/server/api/pages/light-novel-volumes/[id].get'

  defineOptions({ name: 'LightNovelVolumeHeroFinishMark' })

  const props = defineProps<{
    volumeId: number
    progress: LightNovelVolumePageData['progress']
    precedingCount: number
  }>()
  const emit = defineEmits<{ change: [NonNullable<LightNovelVolumePageData['progresses']>] }>()

  const { t } = useLocaleText()
  const busy = ref(false)
  const marked = computed(() => Boolean(props.progress?.marked_finished_at))

  async function mark(through: boolean) {
    if (busy.value) return
    busy.value = true
    try {
      const result = await hikariRequest<'/api/v3/reader/volumes/{volume_id}/finished', 'put'>(
        '/api/v3/reader/volumes/{volume_id}/finished',
        { method: 'put', path: { volume_id: props.volumeId }, body: { through } },
      )
      emit('change', result.progresses)
      toast.success(
        through
          ? t('lightNovelVolume.finish.markedThrough', { count: props.precedingCount })
          : t('lightNovelVolume.finish.markedOne'),
      )
    } catch {
      return
    } finally {
      busy.value = false
    }
  }

  async function undo() {
    if (busy.value) return
    busy.value = true
    try {
      const result = await hikariRequest<'/api/v3/reader/volumes/{volume_id}/finished', 'delete'>(
        '/api/v3/reader/volumes/{volume_id}/finished',
        { method: 'delete', path: { volume_id: props.volumeId } },
      )
      emit('change', result.progresses)
      toast.success(t('lightNovelVolume.finish.undone'))
    } catch {
      return
    } finally {
      busy.value = false
    }
  }
</script>

<template>
  <Button
    v-if="marked"
    variant="link"
    tone="neutral"
    size="sm"
    class="text-xs"
    :loading="busy"
    @click="undo"
  >
    {{ t('lightNovelVolume.finish.undo') }}
  </Button>

  <Button
    v-else-if="precedingCount <= 1"
    variant="link"
    tone="neutral"
    size="sm"
    class="text-xs"
    :loading="busy"
    @click="mark(false)"
  >
    {{ t('lightNovelVolume.finish.mark') }}
  </Button>

  <DropdownMenu v-else :label="t('lightNovelVolume.finish.mark')" align="start">
    <Button variant="link" tone="neutral" size="sm" class="text-xs" :loading="busy">
      {{ t('lightNovelVolume.finish.mark') }}
      <template #trailing><ChevronDown /></template>
    </Button>
    <template #content>
      <DropdownMenuItem @select="mark(false)">
        {{ t('lightNovelVolume.finish.onlyThis') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="mark(true)">
        {{ t('lightNovelVolume.finish.throughThis', { count: precedingCount - 1 }) }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

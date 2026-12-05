<script setup lang="ts">
  import { BookUp } from '@lucide/vue'

  defineOptions({ name: 'MangaHeroContribute' })
  defineProps<{ mangaId: number; title: string }>()

  const open = ref(false)
  const { t } = useLocaleText()
</script>

<template>
  <Button
    login-required
    variant="soft"
    tone="neutral"
    size="sm"
    class="self-start"
    @click="open = true"
  >
    <template #icon><BookUp /></template>
    {{ t('common.contribute') }}
  </Button>
  <ContributeMangaStartDialog v-model:open="open" :series="{ id: mangaId, title }" />
</template>

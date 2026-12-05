<script setup lang="ts">
  import { Panel, SimpleGrid, Stack } from '@hina-ui/vue'
  import type { ContributePageData } from '~~/server/api/pages/contribute.get'
  import { useNovelIntake } from '~/features/contribute/useNovelIntake'
  import NovelSlip from '~/components/contribute/novel/Slip.vue'

  defineProps<{ data: ContributePageData }>()

  const { t } = useLocaleText()
  const intake = useNovelIntake()
  const zone = useTemplateRef<{ $el: HTMLElement }>('zone')
  const slip = useTemplateRef<InstanceType<typeof NovelSlip>>('slip')
  const { isOverDropZone: dragging } = useDropZone(
    computed(() => zone.value?.$el),
    { multiple: true, onDrop: files => slip.value?.receive(files ?? []) },
  )
</script>

<template>
  <Stack gap="lg">
    <SimpleGrid min="var(--contribute-column-min)" gap="lg" class="items-start">
      <Panel ref="zone" :title="t('creator.submission.novel')">
        <NovelSlip ref="slip" :intake="intake" :dragging="dragging" />
      </Panel>
      <Panel :title="t('creator.submission.manga')">
        <ContributeMangaSlip :series="data.manga" />
      </Panel>
    </SimpleGrid>
    <Panel :title="t('common.contribution.wanted')">
      <SimpleGrid min="var(--contribute-column-min)" gap="xl" class="items-start">
        <ContributeNovelList
          :title="t('common.novel')"
          :volumes="data.volumes"
          :target="data.target"
        />
        <ContributeMangaList
          :title="t('common.kind.manga')"
          :chapters="data.chapters"
          :volumes="data.manga_volumes"
        />
      </SimpleGrid>
    </Panel>
  </Stack>
</template>

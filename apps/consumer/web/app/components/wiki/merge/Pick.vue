<script setup lang="ts">
  import { Button, Page } from '@hina-ui/vue'
  import { ArrowLeft } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import type { MergePickPageData } from '~~/server/api/pages/entries/[id]/merge.get'

  defineOptions({ name: 'WikiMergePick' })

  const props = defineProps<{ data: MergePickPageData }>()
  const { typeName } = useWikiDefinitions()
  const active = usePageActive()
  const nav = usePageNav()
  const edit = computed(() => `/entries/${props.data.entry.id}/edit`)
  const { t } = useLocaleText()
</script>

<template>
  <Page size="lg" class="max-md:py-4">
    <WikiPageHead
      :eyebrow="
        t('wiki.revision.eyebrow', {
          type: typeName(data.entry.type),
          label: data.entry.label || t('common.untitled'),
        })
      "
      :title="t('wiki.frame.merge')"
    >
      <template #actions>
        <Button :as="NuxtLink" :to="edit" variant="outline" tone="neutral" size="sm">
          <template #icon><ArrowLeft /></template>
          {{ t('wiki.merge.back') }}
        </Button>
      </template>
    </WikiPageHead>
  </Page>
  <WikiEditorPick
    :open="active"
    :title="t('wiki.merge.pick')"
    :types="[data.entry.type]"
    :exclude="[data.entry.id]"
    :confirm="t('common.next')"
    @close="nav.finish(edit)"
    @pick="item => nav.push(`/entries/${data.entry.id}/merge/${item.id}`)"
  />
</template>

<script setup lang="ts">
  import { Button, Card, Link, Page, PageBody, Panel } from '@hina-ui/vue'
  import { ArrowLeft } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { versionName } from '~/features/wiki/version-name'
  import type { ComparePageData } from '~~/server/api/pages/entries/[id]/history/compare.get'

  defineOptions({ name: 'WikiHistoryCompare' })

  const props = defineProps<{ data: ComparePageData }>()
  const { typeName } = useWikiDefinitions()
  const { t } = useLocaleText()
  const base = computed(() => `/entries/${props.data.entry.id}/history`)
  const name = (at: string | null) => (at ? versionName(at) : '')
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
      :title="t('wiki.revision.compareTitle')"
    >
      <template #actions>
        <Button :as="NuxtLink" :to="base" variant="outline" tone="neutral" size="sm">
          <template #icon><ArrowLeft /></template>
          {{ t('wiki.history.title') }}
        </Button>
      </template>
    </WikiPageHead>
    <PageBody>
      <Panel
        :title="
          t('wiki.revision.range', {
            from: name(data.comparison.from_at),
            to: name(data.comparison.to_at),
          })
        "
      >
        <template #actions>
          <Link :as="NuxtLink" :to="`${base}/${data.comparison.from}`" class="text-sm">
            {{ t('wiki.revision.earlier') }}
          </Link>
          <Link :as="NuxtLink" :to="`${base}/${data.comparison.to}`" class="text-sm">
            {{ t('wiki.revision.later') }}
          </Link>
        </template>
        <Card :padded="false" class="overflow-hidden">
          <WikiDiffTable
            :comparison="data.comparison"
            :type="data.entry.type"
            :names="data.names[data.entry.type]?.properties ?? {}"
          />
        </Card>
      </Panel>
    </PageBody>
  </Page>
</template>

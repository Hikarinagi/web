<script setup lang="ts">
  import {
    AlertDialog,
    Button,
    Card,
    Inline,
    Page,
    PageBody,
    Panel,
    Space,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { ArrowLeft, ChevronLeft, ChevronRight } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { editKey } from '~/features/creator/tabs'
  import { revisionTime } from '~/features/entry/time'
  import { restoreInto } from '~/features/wiki/editor/restore'
  import { versionName } from '~/features/wiki/version-name'
  import type { VersionPageData } from '~~/server/api/pages/entries/[id]/history/[revision].get'

  defineOptions({ name: 'WikiHistoryVersion' })

  const props = defineProps<{ data: VersionPageData }>()
  const emit = defineEmits<{ changed: [] }>()
  const route = useRoute()
  const nav = usePageNav()
  const drafts = useWikiDraftsStore()
  const { typeName } = useWikiDefinitions()
  const active = usePageActive()
  const { t } = useLocaleText()

  const entry = computed(() => props.data.entry)
  const version = computed(() => props.data.version)
  const base = computed(() => `/entries/${entry.value.id}/history`)
  const editPath = computed(() => `/entries/${entry.value.id}/edit`)
  const part = computed(() =>
    props.data.edit.entries.find(item => item.entry.id === entry.value.id),
  )
  const reverted = computed(() => !!(part.value?.reverted_at || props.data.edit.reverted_at))
  const undoable = computed(() => !props.data.edit.batch.imported && !reverted.value)
  const names = computed(() => props.data.names[entry.value.type]?.properties ?? {})
  const pending = computed(() => drafts.count(editKey(entry.value.id)))

  const panel = (name: string) =>
    computed({
      get: () => active.value && route.query.panel === name,
      set: next => {
        if (!next) void nav.close(['panel'])
      },
    })
  const undoOpen = panel('undo')
  const restoreOpen = panel('restore')

  function restore() {
    const values = version.value.content.properties.flatMap(group =>
      group.statements.flatMap(item => (item.after ? [item.after] : [])),
    )
    drafts.update(
      editKey(entry.value.id),
      { title: entry.value.label || t('common.untitled'), path: editPath.value },
      draft => restoreInto(draft, entry.value, values),
    )
    void nav.push({ path: editPath.value, query: { save: '1' } })
  }
</script>

<template>
  <Page size="lg" class="max-md:py-4">
    <WikiPageHead
      :eyebrow="
        t('wiki.revision.eyebrow', {
          type: typeName(entry.type),
          label: entry.label || t('common.untitled'),
        })
      "
      :title="versionName(version.created_at)"
    >
      <template #actions>
        <Button :as="NuxtLink" :to="base" variant="outline" tone="neutral" size="sm">
          <template #icon><ArrowLeft /></template>
          {{ t('wiki.history.title') }}
        </Button>
        <Button
          v-if="undoable"
          variant="outline"
          tone="neutral"
          size="sm"
          @click="nav.query({ panel: 'undo' })"
        >
          {{ t('wiki.revision.undo') }}
        </Button>
        <Button
          v-if="version.number < version.latest"
          variant="outline"
          tone="neutral"
          size="sm"
          @click="nav.query({ panel: 'restore' })"
        >
          {{ t('wiki.revision.restore') }}
        </Button>
      </template>
    </WikiPageHead>
    <PageBody>
      <Panel :title="part?.summary || data.edit.summary || t('wiki.revision.unchanged')">
        <Stack gap="md">
          <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
            <Avatar :user="version.editor" size="sm" />
            <UserName :user="version.editor" class="text-sm" />
            <Text as="span" size="sm" tone="muted" class="shrink-0">
              {{ revisionTime(version.created_at) }}
            </Text>
            <Text v-if="reverted" as="span" size="sm" tone="muted" class="shrink-0">
              {{ t('wiki.history.reverted') }}
            </Text>
          </Inline>
          <Text v-if="version.note" size="sm">{{ version.note }}</Text>
          <WikiBasis v-if="version.basis" :basis="version.basis" />
          <Card v-if="part?.comparison" :padded="false" class="overflow-hidden">
            <WikiDiffTable :comparison="part.comparison" :type="entry.type" :names="names" />
          </Card>
        </Stack>
      </Panel>
      <WikiHistoryValues :content="version.content" :type="entry.type" :names="names" />
      <Inline justify="between">
        <Button
          v-if="version.number > 1"
          :as="NuxtLink"
          :to="`${base}/${version.number - 1}`"
          variant="ghost"
          tone="neutral"
          size="sm"
        >
          <template #icon><ChevronLeft /></template>
          {{ t('wiki.revision.previous') }}
        </Button>
        <Space v-else />
        <Button
          v-if="version.number < version.latest"
          :as="NuxtLink"
          :to="`${base}/${version.number + 1}`"
          variant="ghost"
          tone="neutral"
          size="sm"
        >
          {{ t('wiki.revision.next') }}
          <template #trailing><ChevronRight /></template>
        </Button>
      </Inline>
    </PageBody>
  </Page>
  <WikiChangesUndo
    v-model:open="undoOpen"
    :edit="data.edit"
    :names="data.names"
    :entry="entry.id"
    @done="((undoOpen = false), emit('changed'))"
  />
  <AlertDialog
    v-model:open="restoreOpen"
    :title="t('wiki.revision.restore')"
    :description="
      pending ? t('wiki.revision.restorePending') : t('wiki.revision.restoreDescription')
    "
    :confirm-text="t('wiki.revision.restoreConfirm')"
    :cancel-text="t('common.cancel')"
    @confirm="restore"
  />
</template>

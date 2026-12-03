<script setup lang="ts">
  import { Button, Card, Empty, Panel, Stack } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import type { RouteLocationRaw } from 'vue-router'
  import { NuxtLink } from '#components'
  import type { RelationRow } from '~/features/wiki/editor/relations'
  import type { WikiSearchItem } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiWorkRelationGroup' })

  const props = defineProps<{
    title: string
    rows: RelationRow[]
    cards: Map<number, WikiSearchItem>
    clauses: string[]
    add: RouteLocationRaw
    addLabel: string
  }>()
  const emit = defineEmits<{ remove: [row: RelationRow]; undo: [row: RelationRow] }>()
  defineSlots<{ kind?: (props: { row: RelationRow }) => unknown }>()
  const { t } = useLocaleText()
  const live = computed(() => props.rows.filter(row => row.state !== 'removed').length)
</script>

<template>
  <Panel :title="title" :count="live">
    <template #actions>
      <WikiFieldRule v-if="clauses.length" :label="title" :clauses="clauses" />
      <Button :as="NuxtLink" :to="add" size="sm" variant="outline" tone="neutral">
        <template #icon><Plus /></template>
        {{ addLabel }}
      </Button>
    </template>
    <Empty v-if="!rows.length" :title="t('wiki.relation.empty', { title })" />
    <Card v-else :padded="false" class="p-1">
      <Stack gap="xs">
        <WikiWorkRelationRow
          v-for="row in rows"
          :key="row.key"
          :row="row"
          :card="cards.get(row.other.id)"
          @remove="emit('remove', row)"
          @undo="emit('undo', row)"
        >
          <template v-if="$slots.kind" #kind><slot name="kind" :row="row" /></template>
        </WikiWorkRelationRow>
      </Stack>
    </Card>
  </Panel>
</template>

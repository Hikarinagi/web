<script setup lang="ts">
  import { DropdownMenu, DropdownMenuItem, IconButton } from '@hina-ui/vue'
  import { Ellipsis } from '@lucide/vue'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import type { RelationRow } from '~/features/wiki/editor/relations'
  import type { WikiSearchItem } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiWorkRelationRow' })

  const props = defineProps<{ row: RelationRow; card?: WikiSearchItem }>()
  const emit = defineEmits<{ remove: []; undo: [] }>()
  defineSlots<{ kind?: () => unknown }>()
  const side = inject(EDITOR_SIDE, null)
  const { t } = useLocaleText()
  const STATES = {
    same: null,
    added: 'created',
    changed: 'changed',
    flipped: 'changed',
    removed: 'deleted',
  } as const
</script>

<template>
  <WikiEditorRow
    :label="row.other.label"
    :state="STATES[row.state]"
    :active="side?.isOpen(row.other.id)"
    @open="side?.open(row.other.id)"
  >
    <WikiWorkLine :work="row.other" :card="card" :strike="row.state === 'removed'" />
    <template v-if="$slots.kind && row.state !== 'removed'" #trailing>
      <slot name="kind" />
    </template>
    <template #menu>
      <DropdownMenu align="end">
        <IconButton :label="t('wiki.relation.more')" variant="ghost" tone="neutral" size="sm">
          <Ellipsis />
        </IconButton>
        <template #content>
          <DropdownMenuItem
            v-if="props.row.undo.length && props.row.state !== 'added'"
            @select="emit('undo')"
          >
            {{ t('wiki.relation.undo') }}
          </DropdownMenuItem>
          <DropdownMenuItem v-if="props.row.state !== 'removed'" @select="emit('remove')">
            {{
              props.row.state === 'added' ? t('wiki.relation.uncreate') : t('wiki.relation.remove')
            }}
          </DropdownMenuItem>
        </template>
      </DropdownMenu>
    </template>
  </WikiEditorRow>
</template>

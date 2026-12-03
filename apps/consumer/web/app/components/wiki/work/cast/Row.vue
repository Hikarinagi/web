<script setup lang="ts">
  import {
    Center,
    Chip,
    DropdownMenu,
    DropdownMenuItem,
    IconButton,
    Inline,
    Link,
    Stack,
    Tag,
    Text,
  } from '@hina-ui/vue'
  import { Ellipsis } from '@lucide/vue'
  import { WIKI_PERMISSIONS } from '@hikarinagi/shared'
  import { EDITOR_SIDE } from '~/features/wiki/composables/useEditorSide'
  import { composer } from '~/features/wiki/editor/compose'
  import type { ValueDraft } from '~/features/wiki/editor/draft'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'WikiWorkCastRow' })

  const props = defineProps<{
    appearance: number
    twins: number[]
    position: number
    sortable: boolean
    game: boolean
    flash: boolean
    fallback: ValueDraft['media']
  }>()
  const emit = defineEmits<{ step: [delta: -1 | 1] }>()
  const cast = useCastEntry(() => props.appearance)
  const side = inject(EDITOR_SIDE)!
  const { t } = useLocaleText()
  const { can } = useCreatorPermissions()
  const deletable = computed(() => can(WIKI_PERMISSIONS.DELETE))
  const active = computed(() => side.isOpen(props.appearance))
  const state = computed(() =>
    cast.deleted.value
      ? 'deleted'
      : cast.dirty.value
        ? cast.created.value
          ? 'created'
          : 'changed'
        : null,
  )
  const voices = computed(() =>
    cast.voices.value
      .map(item => item.value.text || item.value.target?.label || '')
      .filter(Boolean)
      .join(t('wiki.qualifier.listSeparator')),
  )
  const forms = computed(
    () =>
      composer(cast.editor)
        .entriesOf('FORM')
        .filter(entry =>
          cast.editor
            .property(entry.id, 'APPEARANCE')
            .values.some(
              item => item.state !== 'removed' && item.value.target?.id === props.appearance,
            ),
        ).length,
  )
  const marks = computed(() => [
    {
      key: 'protagonist',
      label: t('wiki.cast.protagonist'),
      model: cast.protagonist,
      partial: cast.partialProtagonist,
    },
    {
      key: 'capturable',
      label: t('wiki.cast.capturable'),
      model: cast.capturable,
      partial: cast.partialCapturable,
    },
  ])
  function open() {
    if (!cast.deleted.value) side.open(props.appearance)
  }
</script>

<template>
  <WikiEditorRow
    :data-cast="appearance"
    :label="cast.name.value || t('wiki.check.untitled')"
    :state="state"
    :active="active"
    :class="cn('group/cast', flash && 'bg-accent-soft')"
    @open="open"
  >
    <template #leading>
      <Center class="relative size-6">
        <Text
          size="xs"
          tone="faint"
          class="tabular-nums hn-transition group-focus-within/cast:opacity-0 group-hover/cast:opacity-0 max-md:opacity-0"
        >
          {{ position }}
        </Text>
        <WikiFieldGrip
          :disabled="!sortable"
          class="absolute inset-0 opacity-0 hn-transition group-focus-within/cast:opacity-100 group-hover/cast:opacity-100 max-md:opacity-100"
          @step="delta => emit('step', delta)"
        />
      </Center>
    </template>
    <WikiWorkCastAvatar :image="cast.image.value ?? fallback" :name="cast.name.value" />
    <Stack gap="none" class="min-w-0 flex-1">
      <Text
        size="sm"
        weight="medium"
        lang="ja"
        truncate
        :class="cn(cast.deleted.value && 'line-through')"
      >
        {{ cast.name.value || t('wiki.check.untitled') }}
      </Text>
      <Inline gap="sm" align="center" :wrap="false" class="min-w-0">
        <Text size="xs" :tone="voices ? 'muted' : 'faint'" lang="ja" truncate class="min-w-0">
          {{ voices || t('wiki.compose.noVoice') }}
        </Text>
        <Tag v-if="forms" size="sm" class="shrink-0">
          {{ t('wiki.cast.forms', { count: forms }) }}
        </Tag>
      </Inline>
    </Stack>
    <template #trailing>
      <Stack gap="xs" align="end" :inert="cast.deleted.value || undefined">
        <Inline v-if="game" gap="xs" :wrap="false">
          <Chip
            v-for="mark in marks"
            :key="mark.key"
            selectable
            size="sm"
            :selected="mark.model.value"
            @update:selected="value => (mark.model.value = value)"
          >
            {{ mark.label }}
          </Chip>
        </Inline>
        <template v-for="mark in marks" :key="mark.key">
          <Link
            v-if="game && mark.partial.value"
            v-tooltip="mark.partial.value.versions.join(t('wiki.qualifier.listSeparator'))"
            as="button"
            type="button"
            class="text-xs"
            @click="open"
          >
            {{ t('wiki.cast.partial', { mark: mark.label }) }}
          </Link>
        </template>
      </Stack>
      <Tag v-if="cast.deleted.value" tone="danger" size="sm">
        {{ t('wiki.cast.deleting') }}
      </Tag>
    </template>
    <template #menu>
      <DropdownMenu align="end">
        <IconButton :label="t('wiki.cast.more')" variant="ghost" tone="neutral" size="sm">
          <Ellipsis />
        </IconButton>
        <template #content>
          <DropdownMenuItem v-if="cast.created.value" @select="cast.editor.uncreate(appearance)">
            {{ t('wiki.cast.uncreate') }}
          </DropdownMenuItem>
          <DropdownMenuItem v-else-if="cast.deleted.value" @select="cast.erase(false)">
            {{ t('wiki.cast.undoDelete') }}
          </DropdownMenuItem>
          <template v-else>
            <DropdownMenuItem @select="side.choose({ kind: 'character', appearance })">
              {{ t('wiki.side.changeCharacter') }}
            </DropdownMenuItem>
            <DropdownMenuItem v-if="deletable" @select="cast.erase(true)">
              {{ t('wiki.cast.delete') }}
            </DropdownMenuItem>
          </template>
        </template>
      </DropdownMenu>
    </template>
    <template #below>
      <WikiWorkCastNotes
        :appearance="appearance"
        :twins="twins"
        class="relative z-1 ps-18 empty:hidden"
      />
    </template>
  </WikiEditorRow>
</template>

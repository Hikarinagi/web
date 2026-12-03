<script setup lang="ts">
  import {
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuSub,
    IconButton,
  } from '@hina-ui/vue'
  import { Ellipsis } from '@lucide/vue'
  import type { PropertyDefinition, ValueDraft } from '~/features/wiki/editor/draft'
  import type { ExtraKind, QualifierKind } from '~/features/wiki/editor/inputs'
  import { SPOILER_LEVELS, spoilerLabel, type SpoilerLevel } from '~/features/wiki/spoiler'

  defineOptions({ name: 'WikiFieldMenu' })

  const { t } = useLocaleText()

  const props = defineProps<{
    label: string
    definition: PropertyDefinition
    value: ValueDraft
    shown: QualifierKind[]
    extras: ExtraKind[]
    roles?: { value: string; label: string }[]
    relocatable?: boolean
    fixed?: boolean
    added?: boolean
  }>()
  const emit = defineEmits<{
    qualify: [kind: QualifierKind]
    extra: [kind: ExtraKind]
    spoiler: [level: SpoilerLevel]
    recode: [code: string]
    relocate: []
    remove: []
  }>()

  const QUALIFIERS: Record<QualifierKind, string> = {
    version: '指定适用版本',
    period: '指定期间',
    part: '指定适用部分',
    language: '指定语言',
  }
  const qualifiers = computed(() =>
    (props.definition.qualifiers as QualifierKind[]).filter(kind => !props.shown.includes(kind)),
  )
  const ready = ref(false)
  const open = ref(false)
  function activate() {
    ready.value = true
    void nextTick(() => (open.value = true))
  }
  const extras = computed(() =>
    [
      props.definition.reading ? { kind: 'reading' as const, label: '填写读音' } : null,
      props.definition.shape === 'credit' ? { kind: 'song' as const, label: '填写歌曲' } : null,
      props.definition.archive ? { kind: 'archive' as const, label: '填写存档地址' } : null,
    ].filter(item => item && !props.extras.includes(item.kind)),
  )
</script>

<template>
  <IconButton
    v-if="!ready"
    :label="`${label}的更多操作`"
    :tooltip="false"
    variant="ghost"
    tone="neutral"
    size="sm"
    class="shrink-0"
    @pointerenter="ready = true"
    @click="activate"
  >
    <Ellipsis />
  </IconButton>
  <DropdownMenu v-else v-model:open="open" align="end">
    <IconButton
      :label="`${label}的更多操作`"
      :tooltip="false"
      variant="ghost"
      tone="neutral"
      size="sm"
      class="shrink-0"
    >
      <Ellipsis />
    </IconButton>
    <template #content>
      <DropdownMenuItem v-for="kind in qualifiers" :key="kind" @select="emit('qualify', kind)">
        {{ QUALIFIERS[kind] }}
      </DropdownMenuItem>
      <DropdownMenuItem
        v-for="item in extras"
        :key="item!.kind"
        @select="emit('extra', item!.kind)"
      >
        {{ item!.label }}
      </DropdownMenuItem>
      <template v-if="definition.spoilers">
        <DropdownMenuItem
          v-for="level in SPOILER_LEVELS.filter(item => item !== value.spoiler)"
          :key="level"
          @select="emit('spoiler', level)"
        >
          {{ t('wiki.spoiler.mark', { level: spoilerLabel(level) }) }}
        </DropdownMenuItem>
      </template>
      <DropdownMenuSub
        v-if="roles?.length"
        :label="t('wiki.credit.recode')"
        class="max-h-80 overflow-y-auto"
      >
        <DropdownMenuItem
          v-for="role in roles.filter(item => item.value !== value.code)"
          :key="role.value"
          @select="emit('recode', role.value)"
        >
          {{ role.label }}
        </DropdownMenuItem>
      </DropdownMenuSub>
      <template v-if="!fixed">
        <DropdownMenuSeparator />
        <DropdownMenuItem v-if="relocatable" @select="emit('relocate')">
          移到另一个条目
        </DropdownMenuItem>
        <DropdownMenuItem @select="emit('remove')">
          {{ added ? '取消添加' : '删除' }}
        </DropdownMenuItem>
      </template>
    </template>
  </DropdownMenu>
</template>

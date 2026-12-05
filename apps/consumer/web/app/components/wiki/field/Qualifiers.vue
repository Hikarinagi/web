<script setup lang="ts">
  import { IconButton, Inline, Input, MultiSelect, Select, Stack, Text } from '@hina-ui/vue'
  import { X } from '@lucide/vue'
  import type { ValueDraft } from '~/features/wiki/editor/draft'
  import { dateInput, parseDate, type QualifierKind } from '~/features/wiki/editor/inputs'

  defineOptions({ name: 'WikiFieldQualifiers' })

  const props = defineProps<{ versions: NonNullable<ValueDraft['target']>[] }>()
  const model = defineModel<ValueDraft>({ required: true })
  const shown = defineModel<QualifierKind[]>('shown', { required: true })

  const patch = (fields: Partial<ValueDraft>) => (model.value = { ...model.value, ...fields })
  const languages = codeOptions('language')
  const { t } = useLocaleText()
  const versionOptions = computed(() =>
    props.versions.map(item => ({ value: item.id, label: item.label })),
  )

  function date(side: 'from' | 'to', text: string) {
    const parsed = parseDate(text)
    patch(
      side === 'from'
        ? { period_from: parsed.date, period_from_precision: parsed.precision }
        : { period_to: parsed.date, period_to_precision: parsed.precision },
    )
  }

  function drop(kind: QualifierKind) {
    shown.value = shown.value.filter(item => item !== kind)
    if (kind === 'period')
      patch({
        period_from: null,
        period_from_precision: null,
        period_to: null,
        period_to_precision: null,
      })
    if (kind === 'version') patch({ versions: [] })
    if (kind === 'part') patch({ part: null })
    if (kind === 'language') patch({ language: null })
  }

  function pickVersions(ids: (string | number)[]) {
    patch({ versions: props.versions.filter(item => ids.map(Number).includes(item.id)) })
  }
</script>

<template>
  <Stack v-if="shown.length" gap="xs">
    <Inline v-if="shown.includes('period')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('wiki.field.qualifier.period') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <Inline gap="sm" align="center" :wrap="false" class="min-w-0 flex-1">
          <Input
            :model-value="dateInput(model.period_from, model.period_from_precision)"
            :aria-label="t('wiki.field.qualifier.periodFrom')"
            :placeholder="t('wiki.field.qualifier.from')"
            class="min-w-0 flex-1"
            @update:model-value="value => date('from', String(value))"
          />
          <Text as="span" size="sm" tone="muted">{{ t('common.rangeTo') }}</Text>
          <Input
            :model-value="dateInput(model.period_to, model.period_to_precision)"
            :aria-label="t('wiki.field.qualifier.periodTo')"
            :placeholder="t('wiki.field.qualifier.until')"
            class="min-w-0 flex-1"
            @update:model-value="value => date('to', String(value))"
          />
        </Inline>
        <IconButton
          :label="t('wiki.field.qualifier.dropPeriod')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('period')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
    <Inline v-if="shown.includes('version')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('wiki.field.qualifier.version') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <MultiSelect
          :model-value="model.versions.map(item => item.id)"
          :options="versionOptions"
          :aria-label="t('wiki.field.qualifier.version')"
          :placeholder="t('wiki.field.qualifier.pickVersion')"
          class="min-w-0 flex-1"
          @update:model-value="pickVersions"
        />
        <IconButton
          :label="t('wiki.field.qualifier.dropVersion')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('version')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
    <Inline v-if="shown.includes('part')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('wiki.field.qualifier.part') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <Input
          :model-value="model.part ?? ''"
          :aria-label="t('wiki.field.qualifier.part')"
          class="min-w-0 flex-1"
          @update:model-value="value => patch({ part: String(value) || null })"
        />
        <IconButton
          :label="t('wiki.field.qualifier.dropPart')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('part')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
    <Inline v-if="shown.includes('language')" gap="sm" align="center" :wrap="false">
      <Text as="span" size="sm" tone="muted" class="w-16 shrink-0">
        {{ t('common.language') }}
      </Text>
      <Inline gap="xs" align="center" :wrap="false" class="min-w-0 flex-1">
        <Select
          :model-value="model.language"
          :options="languages"
          :aria-label="t('common.language')"
          class="min-w-0 flex-1"
          @update:model-value="value => patch({ language: value ? String(value) : null })"
        />
        <IconButton
          :label="t('wiki.field.qualifier.dropLanguage')"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="drop('language')"
        >
          <X />
        </IconButton>
      </Inline>
    </Inline>
  </Stack>
</template>

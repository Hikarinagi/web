<script setup lang="ts">
  import {
    Button,
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    DisclosureIcon,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { EDITION_FIELDS } from '~/features/manga/edition-fields'

  defineOptions({ name: 'MangaEditionList' })
  const props = defineProps<{
    editions: { label: string; fields: Record<string, string> }[]
  }>()

  const { t } = useLocaleText()
  const open = ref(false)

  const rows = computed(() =>
    props.editions.map(edition => ({
      label: edition.label,
      text: EDITION_FIELDS.map(key => edition.fields[key])
        .filter(Boolean)
        .join(t('common.commaSeparator')),
    })),
  )
</script>

<template>
  <Collapsible v-if="rows.length" v-model:open="open" class="flex flex-col gap-1.5">
    <CollapsibleTrigger as-child>
      <Button variant="link" size="sm" class="self-start">
        <template #trailing><DisclosureIcon /></template>
        {{ open ? t('common.collapse') : t('manga.edition.others', { count: rows.length }) }}
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent>
      <Stack as="ul" gap="none" class="gap-1">
        <Text v-for="row in rows" :key="row.label" as="li" size="xs" class="min-w-0">
          {{ row.label
          }}<Text v-if="row.text" as="span" size="xs" tone="muted" class="wrap-anywhere"
            >{{ t('common.commaSeparator') }}{{ row.text }}</Text
          >
        </Text>
      </Stack>
    </CollapsibleContent>
  </Collapsible>
</template>

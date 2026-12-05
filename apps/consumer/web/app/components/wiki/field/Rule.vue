<script setup lang="ts">
  import { DescriptionDetails, DescriptionList, DescriptionTerm, Stack } from '@hina-ui/vue'

  defineOptions({ name: 'WikiFieldRule' })

  defineProps<{ label: string; clauses: string[]; notes?: { term: string; text: string }[] }>()
  const { t } = useLocaleText()
</script>

<template>
  <Question :title="label" :aria-label="t('wiki.field.ruleOf', { label })" size="md">
    <Stack gap="md">
      <DescriptionList v-if="notes?.length" orientation="horizontal" class="text-sm">
        <template v-for="note in notes" :key="note.term">
          <DescriptionTerm>{{ note.term }}</DescriptionTerm>
          <DescriptionDetails>{{ note.text }}</DescriptionDetails>
        </template>
      </DescriptionList>
      <WikiFieldClauses :clauses="clauses" />
    </Stack>
  </Question>
</template>

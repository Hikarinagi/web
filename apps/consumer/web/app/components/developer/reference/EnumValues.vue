<script setup lang="ts">
  import {
    Button,
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Inline,
    Stack,
  } from '@hina-ui/vue'
  import type { ReferenceEnumValue } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperReferenceEnumValues' })
  const props = defineProps<{ values: ReferenceEnumValue[] }>()
  const { t } = useLocaleText()

  const FOLD = 8
  const all = ref(false)
  const folded = computed(() => !all.value && props.values.length > FOLD + 2)
  const shown = computed(() => (folded.value ? props.values.slice(0, FOLD) : props.values))
</script>

<template>
  <Stack gap="xs" align="start" class="mt-1.5 rounded bg-subtle px-3 py-2">
    <DescriptionList class="flex w-full flex-col gap-1">
      <Inline v-for="item in shown" :key="item.value" gap="md" align="start" :wrap="false">
        <DescriptionTerm class="w-44 shrink-0 font-mono text-xs">{{ item.value }}</DescriptionTerm>
        <DescriptionDetails class="min-w-0 text-xs text-muted">{{ item.label }}</DescriptionDetails>
      </Inline>
    </DescriptionList>
    <Button v-if="folded" variant="link" size="sm" @click="all = true">
      {{ t('developer.reference.showAll', { count: values.length }) }}
    </Button>
  </Stack>
</template>

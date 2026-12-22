<script setup lang="ts">
  import {
    Center,
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    DisclosureIcon,
    Grid,
    IconButton,
    Inline,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import type { ReferenceField } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperReferenceSchemaFields' })
  defineProps<{ fields: ReferenceField[]; response?: boolean }>()
  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="none" class="divide-y divide-line">
    <Collapsible v-for="field in fields" :key="field.name">
      <Stack gap="none" class="py-2">
        <Grid :cols="1" class="gap-1 sm:grid-cols-7 sm:gap-3">
          <Inline as="span" gap="xs" align="start" :wrap="false" class="min-w-0 sm:col-span-2">
            <Center
              v-if="field.children?.length"
              class="-ms-1.5 h-(--text-sm--line-height) shrink-0"
            >
              <CollapsibleTrigger as-child>
                <IconButton
                  size="sm"
                  :tooltip="false"
                  :label="t('developer.reference.children', { name: field.name })"
                >
                  <DisclosureIcon direction="end" />
                </IconButton>
              </CollapsibleTrigger>
            </Center>
            <Text as="span" size="sm" class="min-w-0 font-mono break-words">
              {{ field.name }}
              <Text v-if="field.required && !response" as="span" size="sm" tone="danger">*</Text>
            </Text>
          </Inline>
          <Text
            as="span"
            size="xs"
            tone="muted"
            class="font-mono leading-5 break-words sm:col-span-2"
          >
            {{ field.type }}
          </Text>
          <DeveloperReferenceMarkdown
            v-if="field.description"
            inline
            :html="field.description.html"
            class="sm:col-span-3"
          />
        </Grid>

        <DeveloperReferenceEnumValues v-if="field.enumValues?.length" :values="field.enumValues" />

        <CollapsibleContent v-if="field.children?.length">
          <Stack gap="none" class="mt-2 border-s-2 border-line ps-4">
            <DeveloperReferenceSchemaFields :fields="field.children" :response />
          </Stack>
        </CollapsibleContent>
      </Stack>
    </Collapsible>
  </Stack>
</template>

<script setup lang="ts">
  import { Callout, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { OPEN_API_V3 } from '@hikarinagi/shared'
  import { NuxtLink } from '#components'
  import { CURRENT_VERSION, MIGRATION_GUIDE, referencePath } from '~/features/developer/versions'
  import type { ReferenceEntry } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperReferenceDeprecation' })
  defineProps<{ successors?: ReferenceEntry[] }>()
  const { t } = useLocaleText()
</script>

<template>
  <Callout
    tone="warning"
    :title="t('developer.reference.sunset', { date: formatDate(OPEN_API_V3.sunset, 'date') })"
  >
    <Stack gap="xs">
      <Inline v-if="successors?.length" gap="sm" align="center">
        <Text as="span" size="sm">{{ t('developer.reference.successor') }}</Text>
        <Link
          v-for="item in successors"
          :key="item.id"
          :as="NuxtLink"
          :to="referencePath(CURRENT_VERSION, item.id)"
          underline
          class="text-sm"
        >
          {{ item.summary }}
        </Link>
      </Inline>
      <Text as="p" size="sm">
        <LocaleMessage keypath="developer.reference.migrate">
          <template #guide>
            <Link :as="NuxtLink" :to="MIGRATION_GUIDE" underline>{{
              t('developer.reference.migrationGuide')
            }}</Link>
          </template>
        </LocaleMessage>
      </Text>
    </Stack>
  </Callout>
</template>

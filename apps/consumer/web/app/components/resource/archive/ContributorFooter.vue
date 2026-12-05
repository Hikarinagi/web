<script setup lang="ts">
  import { Stack, Text } from '@hina-ui/vue'
  import type { components } from '@hikarinagi/api-contract/v3'
  import type { RevisionResourceSlug } from '~/features/revision/resources'

  type ResourceContributors = {
    contributors: components['schemas']['UserRefDto'][]
    count: number
  }

  const props = withDefaults(
    defineProps<{
      contributors: ResourceContributors | null
      resourceType: RevisionResourceSlug
      resourceId: number
      updatedAt?: string | null
      standalone?: boolean
    }>(),
    {
      updatedAt: null,
      standalone: false,
    },
  )

  const { t } = useLocaleText()
  const revisedText = computed(() => (props.updatedAt ? timeFromNow(props.updatedAt) : ''))
  const summary = computed(() =>
    props.contributors
      ? revisedText.value
        ? t('resource.archive.maintainedRevised', {
            count: props.contributors.count,
            time: revisedText.value,
          })
        : t('resource.archive.maintained', { count: props.contributors.count })
      : '',
  )
</script>

<template>
  <Stack
    v-if="contributors"
    gap="none"
    :class="cn('gap-2.5 px-5 pb-4', standalone ? 'pt-4' : 'pt-3')"
  >
    <Text as="span" size="xs" tone="muted">{{ summary }}</Text>
    <RevisionLinks :resource-type="resourceType" :resource-id="resourceId" />
    <AvatarStack
      v-if="contributors.contributors.length"
      :users="contributors.contributors"
      :total="contributors.count"
      size="md"
      card
    />
  </Stack>
</template>

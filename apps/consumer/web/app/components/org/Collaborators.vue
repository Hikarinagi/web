<script setup lang="ts">
  import { Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { ProducerPageData } from '~~/server/api/pages/producers/[id].get'
  import { creditRoleLabel } from '~/features/entry/labels'

  defineOptions({ name: 'OrgCollaborators' })
  const props = defineProps<{
    people: NonNullable<ProducerPageData['collaborators']>
  }>()

  const COLLAPSED = 5
  const all = ref(false)
  const shown = computed(() => (all.value ? props.people : props.people.slice(0, COLLAPSED)))
  const { t } = useLocaleText()
</script>

<template>
  <Stack v-if="people.length" gap="xs">
    <Inline justify="between" align="baseline">
      <Text size="sm" tone="muted">{{ t('org.collaborators.title') }}</Text>
      <Link
        v-if="people.length > COLLAPSED"
        as="button"
        type="button"
        class="text-xs"
        @click="all = !all"
      >
        {{ all ? t('common.collapse') : t('org.collaborators.all', { count: people.length }) }}
      </Link>
    </Inline>
    <Inline
      v-for="person in shown"
      :key="person.person_id"
      gap="sm"
      align="baseline"
      justify="between"
      :wrap="false"
    >
      <Inline gap="sm" align="baseline" :wrap="false" class="min-w-0">
        <Link
          :as="NuxtLink"
          :to="`/people/${person.person_id}`"
          tone="neutral"
          class="shrink-0 text-sm font-medium"
          lang="ja"
        >
          {{ person.name }}
        </Link>
        <Text size="xs" tone="muted" class="truncate">
          {{ person.codes.map(creditRoleLabel).join(t('common.listSeparator')) }}
        </Text>
      </Inline>
      <Text size="xs" tone="muted" class="shrink-0 tabular-nums">
        {{ t('common.workCount', { count: person.count }) }}
      </Text>
    </Inline>
  </Stack>
</template>

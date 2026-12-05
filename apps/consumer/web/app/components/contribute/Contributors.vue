<script setup lang="ts">
  import { Empty, Section, SimpleGrid, Stack } from '@hina-ui/vue'
  import type { ContributePageData } from '~~/server/api/pages/contribute.get'

  defineProps<{
    contributors: ContributePageData['contributors'][keyof ContributePageData['contributors']]
  }>()

  const { t } = useLocaleText()
</script>

<template>
  <Section :title="t('contribute.contributors.title')">
    <SimpleGrid v-if="contributors.length" min="6rem" gap="lg">
      <Stack
        v-for="item in contributors"
        :key="item.user.id"
        gap="xs"
        align="center"
        class="min-w-0 text-center"
      >
        <Avatar :user="item.user" card class="size-16!" />
        <UserName :user="item.user" :handle="false" class="max-w-full justify-center" />
        <UserBadges :user="item.user" />
      </Stack>
    </SimpleGrid>
    <Empty v-else :title="t('contribute.contributors.empty')" size="sm" />
  </Section>
</template>

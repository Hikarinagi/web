<script setup lang="ts">
  import { Code, Grid, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'

  defineOptions({ name: 'DeveloperReferenceIntro' })

  const { t } = useLocaleText()

  const GATES = [
    {
      title: t('developer.reference.scopes'),
      detail: t('developer.reference.scopesDetail'),
    },
    {
      title: t('developer.reference.userAuth'),
      detail: t('developer.reference.userAuthDetail'),
    },
  ]
</script>

<template>
  <Stack gap="none" class="gap-4">
    <Text as="p" size="sm" tone="muted" class="leading-relaxed">
      <LocaleMessage keypath="developer.reference.intro">
        <template #data><Code>data</Code></template>
        <template #conventions>
          <Link :as="NuxtLink" to="/developers/guide/conventions" underline>{{
            t('developer.reference.conventions')
          }}</Link>
        </template>
      </LocaleMessage>
    </Text>

    <Stack gap="none" class="divide-y divide-line">
      <Grid
        v-for="gate in GATES"
        :key="gate.title"
        :cols="1"
        class="gap-1 py-2.5 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-4"
      >
        <Text as="span" size="sm">{{ gate.title }}</Text>
        <Text as="span" size="xs" tone="muted" class="leading-relaxed">{{ gate.detail }}</Text>
      </Grid>
    </Stack>
  </Stack>
</template>

<script setup lang="ts">
  import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbSeparator,
    Page,
    PageBody,
    PageHeader,
    Stack,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { DevelopersApiIndexPageData } from '~~/server/api/pages/developers/api/index.get'
  import { referenceTagTitle } from '~/features/developer/referenceLabels'

  defineOptions({ name: 'DevelopersApiIndexPage' })
  definePageMeta({ layout: 'developers', container: 'full', scrollToTop: true })

  const { data } = await useHikariApiData<DevelopersApiIndexPageData>('/api/pages/developers/api', {
    fatal: true,
    watch: false,
  })
  const { t } = useLocaleText()

  const groups = computed(() => {
    const byTag = new Map<
      string,
      { title: string; entries: DevelopersApiIndexPageData['entries'] }
    >()
    for (const entry of data.value?.entries ?? []) {
      const group = byTag.get(entry.tag) ?? { title: referenceTagTitle(entry.tag), entries: [] }
      group.entries.push(entry)
      byTag.set(entry.tag, group)
    }
    return [...byTag.entries()].map(([tag, group]) => ({ tag, ...group }))
  })

  useHikariSeoMeta({
    title: t('developer.docs.reference'),
    description: () => t('developers.api.description'),
  })
</script>

<template>
  <Page v-if="data" size="lg">
    <Stack gap="sm">
      <Breadcrumb>
        <BreadcrumbItem :as="NuxtLink" to="/developers">
          {{ t('common.section.developers') }}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem current>{{ t('developer.docs.reference') }}</BreadcrumbItem>
      </Breadcrumb>

      <PageHeader :title="t('developer.docs.reference')" />
    </Stack>
    <PageBody>
      <DeveloperReferenceIntro />
      <DeveloperApiGroupList v-for="group in groups" :key="group.tag" :group="group" />
    </PageBody>
  </Page>
</template>

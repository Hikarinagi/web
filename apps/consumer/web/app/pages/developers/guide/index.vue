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
  import { useGuideNav } from '~/features/developer/useGuide'

  defineOptions({ name: 'DevelopersGuideIndexPage' })
  definePageMeta({ layout: 'developers', container: 'full', scrollToTop: true })

  const { data: sections } = await useGuideNav()
  const { t } = useLocaleText()

  useHikariSeoMeta({
    title: t('developer.docs.guide'),
    description: () => t('developers.guide.description'),
  })
</script>

<template>
  <Page size="lg">
    <Stack gap="sm">
      <Breadcrumb>
        <BreadcrumbItem :as="NuxtLink" to="/developers">
          {{ t('common.section.developers') }}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem current>{{ t('developer.docs.guide') }}</BreadcrumbItem>
      </Breadcrumb>

      <PageHeader :title="t('developer.docs.guide')" :description="t('developers.guide.intro')" />
    </Stack>
    <PageBody>
      <DeveloperGuideList :sections="sections ?? []" />
    </PageBody>
  </Page>
</template>

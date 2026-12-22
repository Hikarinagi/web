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
  import type { DevelopersApiIndexPageData } from '~~/server/api/pages/developers/api/[version]/index.get'
  import { CURRENT_VERSION, isReferenceVersion, referencePath } from '~/features/developer/versions'

  defineOptions({ name: 'DevelopersApiIndexPage' })
  definePageMeta({
    layout: 'developers',
    container: 'full',
    scrollToTop: true,
    middleware: to =>
      isReferenceVersion(to.params.version)
        ? undefined
        : navigateTo(referencePath('v3', String(to.params.version)), { redirectCode: 301 }),
  })

  const route = useRoute()
  const { t, locale } = useLocaleText()

  const { data } = await useHikariApiData<DevelopersApiIndexPageData>(
    `/api/pages/developers/api/${String(route.params.version)}`,
    { fatal: true, watch: false, query: { locale } },
  )
  const outdated = computed(() => data.value?.version !== CURRENT_VERSION)
  const title = computed(() =>
    t('developer.reference.title', { version: data.value?.version ?? CURRENT_VERSION }),
  )

  useHikariSeoMeta({
    title,
    description: () => t('developers.api.description'),
    noindex: outdated,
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
        <BreadcrumbItem current>{{ title }}</BreadcrumbItem>
      </Breadcrumb>

      <PageHeader :title />
    </Stack>
    <PageBody>
      <DeveloperReferenceDeprecation v-if="outdated" />
      <DeveloperReferenceIntro />
      <DeveloperApiGroupList
        v-for="group in data.groups"
        :key="group.tag"
        :group
        :version="data.version"
      />
    </PageBody>
  </Page>
</template>

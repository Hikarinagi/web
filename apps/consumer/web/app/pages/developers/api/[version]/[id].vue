<script setup lang="ts">
  import {
    Anchor,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbSeparator,
    Page,
    PageAside,
    PageBody,
    PageHeader,
    Stack,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { DevelopersApiOperationPageData } from '~~/server/api/pages/developers/api/[version]/[id].get'
  import { referenceTagTitle } from '~/features/developer/referenceLabels'
  import { CURRENT_VERSION, referencePath } from '~/features/developer/versions'

  defineOptions({ name: 'DevelopersApiOperationPage' })
  definePageMeta({
    layout: 'developers',
    container: 'full',
    scrollToTop: true,
    key: route => route.path,
  })

  const route = useRoute()
  const { t, locale } = useLocaleText()

  const { data } = await useHikariApiData<DevelopersApiOperationPageData>(
    `/api/pages/developers/api/${String(route.params.version)}/${String(route.params.id)}`,
    { fatal: true, watch: false, query: { locale } },
  )
  const outdated = computed(() => data.value?.operation.version !== CURRENT_VERSION)

  const toc = computed(() => {
    if (!data.value) return []
    const operation = data.value.operation
    return [
      { id: 'playground', label: t('developer.api.playground') },
      ...(operation.params.some(param => param.in === 'query')
        ? [{ id: 'params', label: t('developer.api.params') }]
        : []),
      ...(operation.request?.length ? [{ id: 'request', label: t('developer.api.request') }] : []),
      ...(operation.response?.length
        ? [{ id: 'response', label: t('developer.api.response') }]
        : []),
      ...(operation.lines?.length ? [{ id: 'lines', label: t('developer.api.lines') }] : []),
      { id: 'example', label: t('developer.api.example') },
      ...(operation.statuses.length
        ? [{ id: 'statuses', label: t('developer.api.statuses') }]
        : []),
    ]
  })

  useHikariSeoMeta({
    title: () => data.value?.operation.summary ?? t('developer.docs.reference'),
    description: () =>
      data.value
        ? `${data.value.operation.method} ${data.value.operation.path} —— ${data.value.operation.description?.text ?? data.value.operation.summary}`
        : '',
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
        <BreadcrumbItem :as="NuxtLink" :to="referencePath(data.operation.version)">
          {{ t('developer.reference.title', { version: data.operation.version }) }}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem
          :as="NuxtLink"
          :to="`${referencePath(data.operation.version)}#${data.operation.tag}`"
        >
          {{ referenceTagTitle(data.operation.tag) }}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem current>{{ data.operation.summary }}</BreadcrumbItem>
      </Breadcrumb>

      <PageHeader :title="data.operation.summary">
        <Stack gap="md">
          <DeveloperApiEndpointLine :operation="data.operation" />
          <DeveloperReferenceMarkdown
            v-if="data.operation.description"
            :html="data.operation.description.html"
          />
        </Stack>
      </PageHeader>
    </Stack>

    <PageBody>
      <DeveloperReferenceDeprecation v-if="outdated" :successors="data.successors" />
      <DeveloperApiSections :data="data" />
      <DeveloperApiPrevNext :version="data.operation.version" :prev="data.prev" :next="data.next" />
    </PageBody>

    <template #aside>
      <PageAside
        :label="t('developers.toc')"
        class="[&>div]:top-[calc(var(--app-header-height)+2rem)]"
      >
        <Anchor :items="toc" />
      </PageAside>
    </template>
  </Page>
</template>

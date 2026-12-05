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
  import type { DevelopersApiOperationPageData } from '~~/server/api/pages/developers/api/[id].get'
  import { referenceTagTitle } from '~/features/developer/referenceLabels'

  defineOptions({ name: 'DevelopersApiOperationPage' })
  definePageMeta({ layout: 'developers', container: 'full', scrollToTop: true })

  const route = useRoute()
  const id = computed(() => String(route.params.id ?? ''))
  const { t } = useLocaleText()

  const { data } = await useHikariApiData<DevelopersApiOperationPageData>(
    () => `/api/pages/developers/api/${id.value}`,
    { fatal: true, watch: false },
  )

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
        ? `${data.value.operation.method} ${data.value.operation.path} —— ${data.value.operation.summary ?? ''}`
        : '',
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
        <BreadcrumbItem :as="NuxtLink" to="/developers/api">
          {{ t('developer.docs.reference') }}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem :as="NuxtLink" :to="`/developers/api#${data.group.tag}`">
          {{ referenceTagTitle(data.group.tag) }}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem current>{{ data.operation.summary }}</BreadcrumbItem>
      </Breadcrumb>

      <PageHeader :title="data.operation.summary" :description="data.operation.description">
        <DeveloperApiEndpointLine :operation="data.operation" :auth="data.group.auth" />
      </PageHeader>
    </Stack>

    <PageBody>
      <DeveloperApiSections :data="data" />
      <DeveloperApiPrevNext :prev="data.prev" :next="data.next" />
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

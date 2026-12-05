<script setup lang="ts">
  import type { SectionPageData } from '~~/server/api/pages/sections/[id].get'

  defineOptions({ name: 'PageSectionDetail' })
  definePageMeta({ footer: false, container: 'full' })

  const route = useRoute()
  const id = Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)
  const { data } = await useHikariApiData<SectionPageData>(`/api/pages/sections/${id}`, {
    fatal: true,
  })

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: () =>
      data.value ? [data.value.section.name, t('common.kind.section')] : t('common.kind.section'),
    description: () =>
      data.value
        ? [
            data.value.section.description,
            t('sections.description', { name: data.value.section.name }),
          ]
        : undefined,
  })
</script>

<template>
  <SectionDetail v-if="data" :initial="data" :section-id="id" />
</template>

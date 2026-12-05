<script setup lang="ts">
  import { mangaChapterLabel } from '@hikarinagi/shared'
  import { isAuthError, normalizeApiError, throwPageError } from '~/utils/api/error'

  definePageMeta({
    layout: 'reader',
    floatingToolbar: false,
    key: route => route.fullPath,
  })

  useHead({ htmlAttrs: { class: 'overflow-hidden overscroll-none' } })

  const route = useRoute()
  const rawId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
  const rawChapterId = Array.isArray(route.params.chapterId)
    ? route.params.chapterId[0]
    : route.params.chapterId
  const mangaId = Number(rawId)
  const chapterId = Number(rawChapterId)

  const { data, error, refresh } = await useHikariApiData(
    `/api/pages/mangas/reader/${mangaId}/${chapterId}`,
    { toast: false },
  )

  const gated = computed(() => !!error.value && isAuthError(normalizeApiError(error.value)))
  if (error.value && !gated.value) throwPageError(error.value)

  const auth = useAuthStore()
  watch(
    () => auth.isAuthenticated,
    authenticated => {
      if (authenticated && !data.value) void refresh()
    },
  )

  useNsfwDetailGate(() => data.value?.manifest.manga.nsfw)

  const { t } = useLocaleText()
  useHikariSeoMeta({
    title: () => {
      const pageData = data.value
      if (!pageData) return t('common.readOnline')
      const mangaTitle = pageData.manifest.manga.name_cn || pageData.manifest.manga.name
      const chapterPart = mangaChapterLabel(pageData.manifest.chapter)
      return [
        t('mangas.read.chapter', { title: mangaTitle, chapter: chapterPart }),
        t('mangas.read.work', { title: mangaTitle }),
      ]
    },
    noindex: true,
  })

  async function refreshData() {
    await refresh()
  }
</script>

<template>
  <MangaReader v-if="data" :data="data" :refresh-data="refreshData" />
  <MangaReaderLoginGate v-else-if="gated" :manga-id="mangaId" />
</template>

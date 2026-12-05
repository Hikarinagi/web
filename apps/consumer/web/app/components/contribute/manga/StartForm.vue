<script setup lang="ts">
  import {
    Combobox,
    Form,
    FormField,
    FormLayout,
    Input,
    SegmentedControl,
    Select,
  } from '@hina-ui/vue'
  import { ORIGIN_LANGUAGE_CODES } from '@hikarinagi/shared'
  import type { MangaTarget } from '~/features/contribute/manga-target'
  import { useMangaSearch } from '~/features/contribute/useMangaSearch'
  import {
    createMangaProjectSchema,
    type CreateMangaProjectValues,
  } from '~/features/workbench/manga/schemas/manga.schema'
  import { getFieldErrors } from '~/utils/api/error'

  const props = defineProps<{
    series: MangaTarget | null
    hint?: string
    mode?: 'UPLOAD' | 'TRANSLATION'
    lockSeries?: boolean
  }>()

  const { t } = useLocaleText()
  const MODE_OPTIONS = [
    { value: 'UPLOAD', label: t('common.upload') },
    { value: 'TRANSLATION', label: t('common.projectMode.TRANSLATION') },
  ]
  const LANGUAGE_OPTIONS = codeOptions('language', ORIGIN_LANGUAGE_CODES)
  const CHINESE_OPTIONS = LANGUAGE_OPTIONS.filter(option => option.value.startsWith('zh'))

  const { requireLogin } = useAuthGate()
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const target = shallowRef<MangaTarget | null>(props.series)
  const { search, results, loading: searching } = useMangaSearch()
  const values = reactive<CreateMangaProjectValues>({
    mode: props.mode ?? 'UPLOAD',
    hint: props.hint ?? '',
    source_lang: 'zh-Hans',
    target_lang: 'zh-Hans',
  })
  const translation = computed(() => values.mode === 'TRANSLATION')
  const mangaOptions = computed(() =>
    results.value.map(item => ({ value: item.id, label: item.name_cn || item.name })),
  )
  watch(
    () => values.mode,
    mode => {
      values.source_lang = mode === 'TRANSLATION' ? 'ja' : 'zh-Hans'
    },
    { immediate: true },
  )

  function pick(value: string | number | null | undefined) {
    const found = results.value.find(item => item.id === value)
    if (found) target.value = { id: found.id, title: found.name_cn || found.name }
    search.value = ''
  }

  async function onSubmit() {
    if (submitting.value || !target.value || !requireLogin()) return
    submitting.value = true
    try {
      const project = await hikariRequest('/api/v3/manga-projects', {
        method: 'post',
        body: {
          series_id: target.value.id,
          mode: values.mode,
          hint: values.hint?.trim() || null,
          source_lang: values.source_lang as 'ja',
          target_lang: translation.value ? (values.target_lang as 'zh-Hans') : undefined,
        },
      })
      await navigateTo(`/create/manga/${project.id}`)
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }

  defineExpose({
    submit: () => form.value?.submit(),
    submitting,
    ready: computed(() => !!target.value),
  })
</script>

<template>
  <Form
    ref="form"
    :values="values"
    :rules="createMangaProjectSchema"
    :disabled="submitting"
    @submit="onSubmit"
  >
    <FormLayout>
      <FormField name="mode" :label="t('common.type')" required>
        <SegmentedControl v-model="values.mode" :options="MODE_OPTIONS" />
      </FormField>
      <FormField v-if="!lockSeries" name="series" :label="t('common.kind.manga')" required>
        <Combobox
          v-model:search="search"
          :model-value="target?.id ?? null"
          :selected-option="target ? { value: target.id, label: target.title } : undefined"
          :options="mangaOptions"
          :loading="searching"
          ignore-filter
          :placeholder="t('contribute.manga.search')"
          @update:model-value="pick"
        />
      </FormField>
      <FormField name="hint" :label="t('common.contribution.hint')">
        <Input v-model="values.hint" :placeholder="t('common.contribution.hintPlaceholder')" />
      </FormField>
      <FormLayout :columns="translation ? 2 : 1">
        <FormField
          name="source_lang"
          :label="translation ? t('contribute.sourceLang') : t('contribute.manga.imageLang')"
          required
        >
          <Select
            v-model="values.source_lang"
            :options="translation ? LANGUAGE_OPTIONS : CHINESE_OPTIONS"
          />
        </FormField>
        <FormField
          v-if="translation"
          name="target_lang"
          :label="t('contribute.targetLang')"
          required
        >
          <Select v-model="values.target_lang" :options="CHINESE_OPTIONS" />
        </FormField>
      </FormLayout>
    </FormLayout>
  </Form>
</template>

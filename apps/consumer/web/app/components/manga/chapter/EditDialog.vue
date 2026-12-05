<script setup lang="ts">
  import {
    Button,
    DatePicker,
    Dialog,
    Form,
    FormField,
    Input,
    SegmentedControl,
    Select,
    Stack,
  } from '@hina-ui/vue'
  import { useVolumeOptions } from '~/features/manga/composables/useVolumeOptions'
  import {
    mangaChapterEditSchema,
    type MangaChapterEditValues,
  } from '~/features/manga/schemas/chapter.schema'
  import { MANGA_CHAPTER_TYPE_OPTIONS } from '~/features/workbench/labels'
  import { getFieldErrors } from '~/utils/api/error'

  const props = defineProps<{
    seriesId: number
    chapter: {
      id: number
      chapter_type: string
      chapter_number: string | null
      title: string | null
      volume_id: number | null
      publication_date: string | null
    } | null
  }>()
  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{ saved: [] }>()

  const { t } = useLocaleText()
  const TYPE_OPTIONS = [
    ...MANGA_CHAPTER_TYPE_OPTIONS.map(option => ({ ...option, label: t(option.label) })),
    { value: 'VOLUME', label: t('common.facts.volumes') },
  ]
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive<MangaChapterEditValues>({
    chapter_type: 'SERIALIZATION',
    chapter_number: '',
    title: '',
    volume_id: null,
    publication_date: '',
  })
  const wholeVolume = computed(() => values.chapter_type === 'VOLUME')
  const { options, loading } = useVolumeOptions(() => (visible.value ? props.seriesId : null))

  watch(visible, next => {
    if (!next || !props.chapter) return
    form.value?.reset()
    values.chapter_type =
      props.chapter.chapter_type === 'VOLUME' || props.chapter.chapter_type === 'EXTRA'
        ? props.chapter.chapter_type
        : 'SERIALIZATION'
    values.chapter_number = props.chapter.chapter_number ?? ''
    values.title = props.chapter.title ?? ''
    values.volume_id = props.chapter.volume_id
    values.publication_date = props.chapter.publication_date?.slice(0, 10) ?? ''
  })

  async function onSubmit() {
    if (submitting.value || !props.chapter) return
    submitting.value = true
    try {
      await hikariRequest('/api/v3/manga-chapters/{id}', {
        method: 'patch',
        path: { id: props.chapter.id },
        body: {
          chapter_type: values.chapter_type,
          chapter_number: wholeVolume.value ? null : values.chapter_number?.trim() || null,
          title: values.title?.trim() || null,
          volume_id: values.volume_id ?? null,
          publication_date: values.publication_date || null,
        },
      })
      visible.value = false
      emit('saved')
    } catch (error) {
      form.value?.setErrors(getFieldErrors(error))
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <Dialog
    v-model:open="visible"
    :title="wholeVolume ? t('common.editVolumeInfo') : t('common.editChapterInfo')"
    size="sm"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="mangaChapterEditSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <Stack gap="md">
          <FormField name="chapter_type" :label="t('common.type')" required>
            <SegmentedControl v-model="values.chapter_type" :options="TYPE_OPTIONS" />
          </FormField>
          <FormField
            v-if="!wholeVolume"
            name="chapter_number"
            :label="t('common.chapterNumberField')"
            :required="values.chapter_type === 'SERIALIZATION'"
          >
            <Input v-model="values.chapter_number" placeholder="12" />
          </FormField>
          <FormField
            name="title"
            :label="t('common.title')"
            :required="values.chapter_type === 'EXTRA'"
            :description="
              values.chapter_type === 'EXTRA' ? undefined : t('manga.chapter.titleHint')
            "
            description-placement="control"
          >
            <Input v-model="values.title" />
          </FormField>
          <FormField
            name="volume_id"
            :label="wholeVolume ? t('common.facts.volumes') : t('manga.chapter.belongsTo')"
            :required="wholeVolume"
          >
            <Select
              v-model="values.volume_id"
              :options="options"
              :loading="loading"
              :clearable="!wholeVolume"
              :placeholder="
                wholeVolume ? t('manga.chapter.pickVolume') : t('manga.chapter.unassigned')
              "
            />
          </FormField>
          <FormField name="publication_date" :label="t('manga.chapter.publishedOn')">
            <DatePicker v-model="values.publication_date" clearable />
          </FormField>
        </Stack>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="visible = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">{{ t('common.save') }}</Button>
    </template>
  </Dialog>
</template>

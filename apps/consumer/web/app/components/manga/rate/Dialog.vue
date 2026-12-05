<script setup lang="ts">
  import {
    Button,
    Checkbox,
    Dialog,
    Form,
    FormField,
    FormLayout,
    Space,
    Stack,
    Textarea,
  } from '@hina-ui/vue'
  import { useRateForm } from '~/features/manga/useRateForm'
  import {
    MANGA_STATUS_ORDER,
    type MangaRate,
    type UpsertMangaRateBody,
  } from '~/features/manga/rate'

  defineOptions({ name: 'MangaRateDialog' })

  const { t } = useLocaleText()

  const statusOptions = MANGA_STATUS_ORDER.filter(value => value !== 'PLAN').map(value => ({
    value,
    label: codeText('mangaRateStatus', value),
  }))

  const props = defineProps<{
    rate: MangaRate | null
    workTitle: string
    upsert: (body: UpsertMangaRateBody) => Promise<MangaRate | null>
    remove: () => Promise<unknown>
  }>()
  const visible = defineModel<boolean>('visible', { required: true })

  const {
    form,
    values,
    rules,
    submitting,
    isEdit,
    title,
    prepare,
    submit,
    clearScore,
    removeStatus,
  } = useRateForm({
    rate: () => props.rate,
    workTitle: () => props.workTitle,
    upsert: props.upsert,
    remove: props.remove,
    close: () => {
      visible.value = false
    },
  })

  watch(
    visible,
    next => {
      if (next) void prepare()
    },
    { immediate: true },
  )
</script>

<template>
  <Dialog v-model:open="visible" :title="title" :locked="submitting">
    <template #content>
      <Form ref="form" :values="values" :rules="rules" @submit="submit">
        <FormLayout>
          <WorkRateStatusPills v-model="values.status" :options="statusOptions" />
          <WorkRateScore v-model="values.rate" />

          <FormField name="rate_content" :label="t('common.rate.content')">
            <Textarea
              v-model="values.rate_content"
              :rows="3"
              autosize
              :placeholder="t('manga.rate.placeholder')"
              class="w-full"
            />
          </FormField>

          <Stack gap="sm">
            <Checkbox v-model="values.is_spoiler">{{ t('common.rate.isSpoiler') }}</Checkbox>
            <Checkbox v-model="values.status_private">{{
              t('common.rate.statusPrivate')
            }}</Checkbox>
          </Stack>
        </FormLayout>
      </Form>
    </template>

    <template #footer>
      <WorkRateDangerActions
        v-if="isEdit"
        :clear="clearScore"
        :remove="removeStatus"
        :disabled="submitting"
      />
      <Space size="flex" />
      <Button :loading="submitting" :disabled="submitting" @click="form?.submit()">{{
        t('common.rate.updateStatus')
      }}</Button>
    </template>
  </Dialog>
</template>

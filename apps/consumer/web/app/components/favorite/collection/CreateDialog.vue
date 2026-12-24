<script setup lang="ts">
  import { Button, Dialog, Form, FormField, Input, Switch, Textarea } from '@hina-ui/vue'
  import { useFavoriteCollections } from '~/features/favorite/composables/useFavoriteCollections'
  import type { FavoriteEntityType } from '~/features/favorite/entity'
  import { collectionSchema } from '~/features/favorite/schemas/collection.schema'
  import { getFieldErrors } from '~/utils/api/error'

  defineOptions({ name: 'FavoriteCollectionCreateDialog' })

  const props = defineProps<{ type: FavoriteEntityType; id: number }>()
  const visible = defineModel<boolean>('visible', { required: true })
  const emit = defineEmits<{ created: [] }>()

  const { t } = useLocaleText()
  const { create } = useFavoriteCollections(props.type, props.id)

  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const submitting = ref(false)
  const values = reactive({ name: '', description: '', is_private: false })

  watch(visible, next => {
    if (!next) return
    values.name = ''
    values.description = ''
    values.is_private = false
  })

  async function onSubmit() {
    if (submitting.value) return
    submitting.value = true
    try {
      await create({ ...values, name: values.name.trim() })
      visible.value = false
      emit('created')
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
    :title="t('common.collection.create')"
    size="md"
    :locked="submitting"
  >
    <template #content>
      <Form
        ref="form"
        :values="values"
        :rules="collectionSchema"
        :disabled="submitting"
        @submit="onSubmit"
      >
        <FormField name="name" :label="t('favorite.create.name')" required>
          <Input
            v-model="values.name"
            autocomplete="off"
            :placeholder="t('common.collection.namePlaceholder')"
          />
        </FormField>

        <FormField name="description" :label="t('common.intro')">
          <Textarea
            v-model="values.description"
            :rows="3"
            :placeholder="t('favorite.create.descriptionPlaceholder')"
            class="w-full"
          />
        </FormField>

        <FormField
          name="is_private"
          :description="t('common.collection.privateHint')"
          description-placement="control"
        >
          <Switch v-model="values.is_private" control-placement="end" block>
            {{ t('common.collection.private') }}
          </Switch>
        </FormField>
      </Form>
    </template>

    <template #footer>
      <Button variant="ghost" tone="neutral" :disabled="submitting" @click="visible = false">
        {{ t('common.cancel') }}
      </Button>
      <Button :loading="submitting" @click="form?.submit()">
        {{ t('favorite.create.submit') }}
      </Button>
    </template>
  </Dialog>
</template>

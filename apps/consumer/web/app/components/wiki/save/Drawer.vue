<script setup lang="ts">
  import {
    Button,
    Callout,
    Checkbox,
    Drawer,
    Form,
    FormField,
    Inline,
    Input,
    Link,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { ComponentPublicInstance } from 'vue'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useSaveFlow, type EditResult } from '~/features/wiki/composables/useSaveFlow'
  import { evidenceErrors } from '~/features/wiki/editor/issues'
  import { problemsOf } from '~/features/wiki/editor/problems'
  import {
    evidenceSchema,
    saveSchema,
    type EvidenceValues,
  } from '~/features/wiki/schemas/save.schema'

  defineOptions({ name: 'WikiSaveDrawer' })

  const emit = defineEmits<{ saved: [result: EditResult | undefined] }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const { t } = useLocaleText()
  const flow = useSaveFlow(editor, result => emit('saved', result))
  const form = useTemplateRef<InstanceType<typeof Form>>('form')
  const sources = useTemplateRef<InstanceType<typeof Form>>('sources')
  const list = useTemplateRef<ComponentPublicInstance>('list')
  const conflicting = ref(false)

  onDeactivated(() => {
    conflicting.value = false
  })
  const open = useQueryPanel('save')
  const problems = computed(() =>
    problemsOf(
      editor.draft.value,
      editor.members.value,
      editor.definitions.value,
      editor.statements.value,
    ),
  )
  const preview = computed(() => {
    const root = editor.root === null ? undefined : editor.entries.value.get(editor.root)
    if (root?.resource?.kind !== 'galgame' || route.query.panel === 'preview') return null
    const { save: _save, ...query } = route.query
    return { path: route.path, query: { ...query, panel: 'preview' } }
  })
  const values = computed(() => ({
    note: editor.draft.value.note,
    url: editor.draft.value.basis.url,
  }))
  const evidence = computed<EvidenceValues>(() => {
    const draft = editor.draft.value
    return Object.fromEntries([
      ...Object.entries(draft.removed).flatMap(
        ([id, reason]): [string, EvidenceValues[string]][] =>
          reason === 'CONTRADICTED' || reason === 'WRONG_ENTRY'
            ? [[id, { reason, ...(draft.contradicting[Number(id)] ?? { url: '', excerpt: '' }) }]]
            : [],
      ),
      ...Object.entries(draft.deleted).map(([id, source]): [string, EvidenceValues[string]] => [
        `entry-${id}`,
        { reason: 'DELETED', ...source },
      ]),
    ])
  })
  const blocked = computed(
    () => problems.value.length > 0 || editor.issues.value.length > 0 || !editor.count.value,
  )
  watch([editor.issues, open], async ([issues]) => {
    const errors = evidenceErrors(issues)
    if (!Object.keys(errors).length) return
    await nextTick()
    sources.value?.setErrors(errors)
  })

  function refresh() {
    if ((open.value || editor.checked.value) && editor.count.value) void flow.inspect()
    else if (!editor.count.value) editor.checked.value = null
  }
  watch(open, refresh, { immediate: true })
  watchDebounced(() => editor.draft.value, refresh, { debounce: 600, deep: true })

  async function submit() {
    if (blocked.value) return
    await sources.value?.submit()
    if (sources.value?.invalid) return
    if (flow.check.value?.conflicts.length) {
      conflicting.value = true
      return
    }
    if (await flow.save()) open.value = false
    else if (editor.issues.value.length) {
      await nextTick()
      list.value?.$el?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
    }
  }

  async function resolved() {
    await flow.inspect()
    if (!flow.check.value?.conflicts.length) await submit()
  }
</script>

<template>
  <Drawer
    v-model:open="open"
    :title="t('common.saveChanges')"
    size="lg"
    :locked="flow.saving.value"
  >
    <template #content>
      <Stack gap="lg">
        <Inline gap="sm" align="center" justify="between">
          <Text size="sm" tone="muted">
            {{ t('wiki.save.count', { count: editor.count.value }) }}
          </Text>
          <Link v-if="preview" :as="NuxtLink" :to="preview" class="text-sm">
            {{ t('wiki.save.previewGame') }}
          </Link>
        </Inline>
        <WikiSaveProblems ref="list" :problems="problems" />
        <WikiSaveEffects v-if="flow.check.value" :preview="flow.check.value" />
        <Form
          ref="sources"
          :values="evidence"
          :rules="evidenceSchema"
          :disabled="flow.saving.value"
        >
          <WikiSaveChanges />
        </Form>
      </Stack>
    </template>
    <template #footer>
      <Stack gap="sm" class="w-full">
        <Form
          ref="form"
          :values="values"
          :rules="saveSchema"
          :disabled="flow.saving.value"
          @submit="submit"
        >
          <Stack gap="sm">
            <FormField name="note">
              <Input
                :model-value="values.note"
                :placeholder="t('wiki.save.note')"
                :aria-label="t('wiki.save.note')"
                @update:model-value="value => editor.note(String(value))"
              />
            </FormField>
            <FormField name="url" :label="t('common.basis')">
              <Stack gap="sm">
                <Callout>{{ t('wiki.save.basisHint') }}</Callout>
                <WikiSaveBasis />
              </Stack>
            </FormField>
          </Stack>
        </Form>
        <Inline gap="sm" align="center" :wrap="false">
          <Checkbox v-model="flow.watching.value" class="me-auto">
            {{ t('wiki.save.watch') }}
          </Checkbox>
          <Button
            variant="ghost"
            tone="neutral"
            :disabled="flow.saving.value"
            @click="open = false"
          >
            {{ t('common.continueEditing') }}
          </Button>
          <Button
            :loading="flow.saving.value || flow.checking.value"
            :disabled="blocked"
            @click="form?.submit()"
          >
            {{ t('common.save') }}
          </Button>
        </Inline>
      </Stack>
    </template>
  </Drawer>
  <WikiSaveConflict
    v-model:open="conflicting"
    :conflicts="flow.check.value?.conflicts ?? []"
    @resolved="resolved"
  />
</template>

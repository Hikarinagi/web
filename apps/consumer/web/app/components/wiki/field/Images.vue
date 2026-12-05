<script setup lang="ts">
  import { Empty, FileUpload, SimpleGrid, Stack } from '@hina-ui/vue'
  import type { ComponentPublicInstance } from 'vue'
  import { IMAGE_TYPES, isAcceptedImage, uploadImage } from '~/components/media-library/lib/upload'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
  import { useSortableList } from '~/features/wiki/composables/useSortableList'
  import { emptyValue, type PropertyDefinition } from '~/features/wiki/editor/draft'
  import { mediaDraft } from '~/features/wiki/editor/inputs'
  import type { WorkingProperty } from '~/features/wiki/editor/working'

  defineOptions({ name: 'WikiFieldImages' })

  const props = defineProps<{
    entry: number
    definition: PropertyDefinition
    label: string
    view: WorkingProperty
  }>()
  const editor = inject(ENTRY_EDITOR)!
  const uploading = ref(false)
  const { t } = useLocaleText()
  const single = computed(
    () => props.definition.cardinality === 'single' && !props.definition.qualifiers.length,
  )
  const logo = computed(() => props.definition.property === 'TITLE_LOGO')
  const trim = computed(() =>
    logo.value
      ? 'logo'
      : props.definition.property === 'IMAGE' && editor.typeOf(props.entry) === 'APPEARANCE'
        ? 'portrait'
        : undefined,
  )
  const ratio = computed(() =>
    props.definition.property === 'SAMPLE_IMAGE' || logo.value
      ? 16 / 9
      : props.definition.property === 'IMAGE'
        ? 1
        : 3 / 4,
  )
  const live = computed(() =>
    props.view.values.filter(item => item.state !== 'removed' && item.state !== 'moved_out'),
  )
  const sortable = computed(() => props.definition.cardinality === 'multiple')
  const grid = useTemplateRef<ComponentPublicInstance>('grid')
  const { step } = useSortableList(grid, {
    attribute: 'data-value',
    enabled: sortable,
    ids: () => props.view.values.map(item => item.id),
    arrange: ids => editor.arrange(props.entry, props.definition.property, ids),
  })

  async function upload(files: File | File[] | null) {
    const list = Array.isArray(files) ? files : files ? [files] : []
    uploading.value = true
    try {
      for (const file of list) {
        const uploaded = await uploadImage(file, { trim: trim.value })
        if (!uploaded) continue
        const media = mediaDraft(uploaded)
        const first = live.value[0]
        if (single.value && first) editor.set(first.id, { ...first.value, media })
        else editor.add(props.entry, props.definition.property, { ...emptyValue(), media })
      }
    } finally {
      uploading.value = false
    }
  }

  const area = useTemplateRef('area')
  const hovered = useElementHover(() => area.value?.$el)
  useEventListener('paste', (event: ClipboardEvent) => {
    if (uploading.value || !hovered.value) return
    const target = event.target instanceof HTMLElement ? event.target : null
    if (target?.isContentEditable || target?.closest('input, textarea')) return
    const files = Array.from(event.clipboardData?.files ?? []).filter(isAcceptedImage)
    if (!files.length) return
    event.preventDefault()
    void upload(single.value ? files.slice(0, 1) : files)
  })
</script>

<template>
  <Stack ref="area" gap="md">
    <Empty v-if="!view.values.length" :title="t('wiki.field.emptyOf', { label })" />
    <SimpleGrid v-else ref="grid" :min="single ? '12rem' : '13rem'" gap="md">
      <Stack
        v-for="item in view.values"
        :key="item.id"
        :data-value="item.id"
        gap="none"
        class="group/sort relative min-w-0"
      >
        <WikiFieldValue
          :item="item"
          :entry="entry"
          :definition="definition"
          :label="label"
          card
          :ratio="ratio"
          :contain="logo"
        />
        <WikiFieldGrip
          v-if="sortable"
          :disabled="item.id < 0"
          class="absolute top-3 left-3 bg-surface text-muted opacity-0 shadow-sm hn-transition group-focus-within/sort:opacity-100 group-hover/sort:opacity-100 max-md:opacity-100"
          @step="delta => step(item.id, delta)"
        />
      </Stack>
    </SimpleGrid>
    <FileUpload
      :model-value="single ? null : []"
      :multiple="!single"
      :accept="IMAGE_TYPES.join(',')"
      :loading="uploading"
      :list="false"
      @update:model-value="upload"
    >
      {{ t('wiki.field.dropImages') }}
    </FileUpload>
  </Stack>
</template>

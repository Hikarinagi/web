<script setup lang="ts">
  import { AspectRatio, FileUpload, Inline, Select, Stack, Tag, Text } from '@hina-ui/vue'
  import { ImageUp } from '@lucide/vue'
  import { IMAGE_TYPES, uploadImage } from '~/components/media-library/lib/upload'
  import type { ValueDraft } from '~/features/wiki/editor/draft'
  import { mediaDraft } from '~/features/wiki/editor/inputs'
  import { spoilerLabel } from '~/features/wiki/spoiler'
  import { cn } from '~/utils/cn'
  import { RATING_KEYS } from '~/utils/media/image'

  defineOptions({ name: 'WikiFieldImage' })

  const props = defineProps<{
    label: string
    rating: { sexual: number | null; violence: number | null }
    card?: boolean
    ratio?: number
    contain?: boolean
    trim?: 'portrait' | 'logo'
  }>()
  const emit = defineEmits<{ rate: [rating: { sexual: number; violence: number }] }>()
  const model = defineModel<ValueDraft>({ required: true })

  const uploading = ref(false)
  const { t } = useLocaleText()
  const sexualLevels = RATING_KEYS.sexual.map((key, value) => ({ value, label: t(key) }))
  const violenceLevels = RATING_KEYS.violence.map((key, value) => ({ value, label: t(key) }))

  async function upload(files: File | File[] | null) {
    const file = Array.isArray(files) ? files[0] : files
    if (!file) return
    uploading.value = true
    try {
      const media = await uploadImage(file, { trim: props.trim })
      if (media) model.value = { ...model.value, media: mediaDraft(media) }
    } finally {
      uploading.value = false
    }
  }

  function rate(field: 'sexual' | 'violence', value: string | number | null | undefined) {
    if (value === null || value === undefined) return
    emit('rate', {
      sexual: props.rating.sexual ?? 0,
      violence: props.rating.violence ?? 0,
      [field]: Number(value),
    })
  }
</script>

<template>
  <Stack v-if="card" gap="sm" class="group/image">
    <AspectRatio :ratio="ratio ?? 3 / 4" class="relative overflow-hidden rounded-sm bg-inset">
      <HikariImage
        v-if="model.media"
        :src="model.media"
        :alt="label"
        preset="small"
        preview
        :spoiler="false"
        class="size-full"
        :image-class="contain ? 'size-full object-contain p-2' : 'size-full object-cover'"
      />
      <Tag v-if="model.spoiler !== 'NONE'" tone="warning" size="sm" class="absolute top-1 left-1">
        {{ spoilerLabel(model.spoiler) }}
      </Tag>
      <FileUpload
        variant="button"
        :accept="IMAGE_TYPES.join(',')"
        :loading="uploading"
        :list="false"
        :class="
          cn(
            'absolute right-2 bottom-2 w-auto rounded-md bg-surface shadow-sm hn-transition group-focus-within/image:opacity-100 group-hover/image:opacity-100 max-md:opacity-100',
            !uploading && 'opacity-0',
          )
        "
        @update:model-value="upload"
      >
        <template #icon><ImageUp /></template>
        {{ t('wiki.field.replaceImage') }}
      </FileUpload>
    </AspectRatio>
    <Inline gap="xs" align="end" :wrap="false">
      <Stack gap="none" class="min-w-0 flex-1">
        <Text size="xs" tone="muted">{{ t('wiki.field.rating.sexual') }}</Text>
        <Select
          :model-value="rating.sexual"
          :options="sexualLevels"
          size="sm"
          :placeholder="t('wiki.field.rating.unrated')"
          :aria-label="t('wiki.field.rating.sexual')"
          @update:model-value="value => rate('sexual', value)"
        />
      </Stack>
      <Stack gap="none" class="min-w-0 flex-1">
        <Text size="xs" tone="muted">{{ t('wiki.field.rating.violence') }}</Text>
        <Select
          :model-value="rating.violence"
          :options="violenceLevels"
          size="sm"
          :placeholder="t('wiki.field.rating.unrated')"
          :aria-label="t('wiki.field.rating.violence')"
          @update:model-value="value => rate('violence', value)"
        />
      </Stack>
      <slot name="menu" />
    </Inline>
  </Stack>
  <Inline v-else gap="md" align="start">
    <HikariImage
      v-if="model.media"
      :src="model.media"
      :alt="label"
      preset="small"
      preview
      :spoiler="false"
      class="size-24 shrink-0 overflow-hidden rounded-md"
      image-class="size-full object-cover"
    />
    <Stack gap="sm" class="min-w-0">
      <FileUpload
        variant="button"
        :accept="IMAGE_TYPES.join(',')"
        :loading="uploading"
        :list="false"
        @update:model-value="upload"
      >
        {{ model.media ? t('wiki.field.replaceImage') : t('wiki.field.uploadImage') }}
      </FileUpload>
      <Inline v-if="model.media" gap="sm" align="center">
        <Text as="span" size="sm" tone="muted">{{ t('wiki.field.rating.sexual') }}</Text>
        <Select
          :model-value="rating.sexual"
          :options="sexualLevels"
          :aria-label="t('wiki.field.rating.sexual')"
          :placeholder="t('wiki.field.rating.unrated')"
          class="w-28"
          @update:model-value="value => rate('sexual', value)"
        />
        <Text as="span" size="sm" tone="muted">{{ t('wiki.field.rating.violence') }}</Text>
        <Select
          :model-value="rating.violence"
          :options="violenceLevels"
          :aria-label="t('wiki.field.rating.violence')"
          :placeholder="t('wiki.field.rating.unrated')"
          class="w-28"
          @update:model-value="value => rate('violence', value)"
        />
      </Inline>
    </Stack>
  </Inline>
</template>

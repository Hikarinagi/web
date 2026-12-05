<script setup lang="ts">
  import { Card, IconButton, Inline, ScrollArea, Stack, Text } from '@hina-ui/vue'
  import { AnimatePresence, motion } from 'motion-v'
  import { Trash2 } from '@lucide/vue'
  import type { EditorDocument } from '@hikarinagi/editor-schema'
  import { useEditorHost } from './composables/useEditorHost'
  import EditorToolbarDropdown from '~/components/hikari-editor/toolbar/Dropdown.vue'
  import type { ToolbarDropdownItem } from '~/components/hikari-editor/plugins/types'
  import type { EmojiSetDisplay } from '~/components/hikari-content/composables/useContentEmojiSets'
  import type { EntitySummaries } from '~/components/hikari-content/composables/useContentSummaries'
  import type { MediaValue } from '~/components/media-library/types'
  import { EASE, TRANSITION } from '~/lib/motion'

  defineOptions({ name: 'CommentEditor' })

  const props = withDefaults(
    defineProps<{
      initialContent?: EditorDocument
      documentEmojiSets?: EmojiSetDisplay[]
      initialSummaries?: EntitySummaries
      placeholder?: string
      submitting?: boolean
      submitLabel?: string
      cancelLabel?: string
      showCancel?: boolean
      autofocus?: boolean
      collapsible?: boolean
      replyToName?: string | null
      initialAttachments?: MediaValue[]
      rows?: number
      overlayEnabled?: boolean
    }>(),
    {
      placeholder: undefined,
      submitLabel: undefined,
      cancelLabel: undefined,
      showCancel: false,
      autofocus: false,
      collapsible: false,
      replyToName: null,
      initialAttachments: () => [],
      rows: 3,
      overlayEnabled: true,
    },
  )

  const emit = defineEmits<{
    submit: [
      content_json: EditorDocument,
      emojiSets: EmojiSetDisplay[],
      attachments: MediaValue[],
      summaries: EntitySummaries,
    ]
    cancel: []
  }>()

  const { t } = useLocaleText()
  const placeholderText = computed(() => props.placeholder ?? t('comment.editor.placeholder'))
  const submitText = computed(() => props.submitLabel ?? t('comment.editor.submit'))
  const cancelText = computed(() => props.cancelLabel ?? t('common.cancel'))

  const {
    editor,
    plugins,
    pluginContext,
    isEmpty,
    charCount,
    charLimit,
    overLimit,
    trySubmit,
    openEmojiPicker,
    openMentionPicker,
    toggleSpoiler,
    selectionEmpty,
    spoilerActive,
    attachments,
    attachmentsFull,
    openMediaLibrary,
    removeAttachment,
    clearAttachments,
  } = useEditorHost({
    initialContent: props.initialContent,
    documentEmojiSets: () => props.documentEmojiSets,
    initialSummaries: () => props.initialSummaries,
    placeholder: placeholderText.value,
    autofocus: props.autofocus,
    isSubmitting: () => props.submitting ?? false,
    initialAttachments: () => props.initialAttachments,
    onSubmit: (json, sets, atts, summaries) => emit('submit', json, sets, atts, summaries),
  })

  const WORK_CARD_IDS = ['galgame', 'light_novel', 'light_novel_volume']
  const workCardItems: ToolbarDropdownItem[] = (
    plugins.find(p => p.id === 'entity-card')?.toolbarItem?.dropdownItems ?? []
  ).filter(d => WORK_CARD_IDS.includes(d.id))
  const workDropdown = useTemplateRef<InstanceType<typeof EditorToolbarDropdown>>('workDropdown')
  function onWorkCardClick(event: MouseEvent) {
    const trigger = event.currentTarget as HTMLElement | null
    if (!trigger) return
    workDropdown.value?.open(workCardItems, trigger)
  }

  const boxRef = ref<HTMLElement>()
  const { focused } = useFocusWithin(boxRef)
  const opened = ref(!props.collapsible)
  watch(focused, f => {
    if (f) opened.value = true
  })
  watch(
    () => props.replyToName,
    name => {
      if (!name) return
      opened.value = true
      editor.value?.commands.focus()
    },
  )
  const active = computed(
    () =>
      opened.value || !isEmpty.value || props.replyToName !== null || attachments.value.length > 0,
  )
  const inputMinH = computed(() => `${(active.value ? props.rows : 1) * 21}px`)
  function reset() {
    opened.value = false
    editor.value?.commands.clearContent()
    clearAttachments()
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  function focus() {
    opened.value = true
    editor.value?.commands.focus()
  }
  function onCancel() {
    reset()
    emit('cancel')
  }

  defineExpose({ focus, reset })
</script>

<template>
  <Card
    ref="boxRef"
    :padded="false"
    :class="
      cn(
        'flex flex-col rounded-(--editor-chrome-radius) transition-[border-color,box-shadow] duration-200',
        focused ? 'border-accent ring-2 ring-accent-soft' : 'border-line',
      )
    "
    :style="{ '--editor-input-min-h': inputMinH }"
  >
    <Stack gap="none" class="comment-editor-input max-h-50 overflow-y-auto px-3 py-2.25">
      <Text
        v-if="!editor"
        size="sm"
        class="leading-normal text-(--editor-placeholder-color)"
        :style="{ minHeight: 'var(--editor-input-min-h)' }"
      >
        {{ placeholderText }}
      </Text>
      <HikariEditor v-else :editor="editor" />
    </Stack>

    <AnimatePresence>
      <motion.div
        v-if="attachments.length"
        key="attachments"
        :initial="{ height: 0, opacity: 0 }"
        :animate="{ height: 'auto', opacity: 1 }"
        :exit="{ height: 0, opacity: 0 }"
        :transition="TRANSITION"
        class="overflow-hidden"
      >
        <ScrollArea direction="horizontal" class="px-3 pb-2">
          <Inline gap="sm" :wrap="false">
            <Card
              v-for="m in attachments"
              :key="m.id"
              :padded="false"
              class="group/thumb relative size-16 shrink-0 shadow-none"
            >
              <HikariImage
                :src="m"
                alt=""
                preset="small"
                class="size-full"
                image-class="size-full object-cover"
              >
                <template #empty />
                <template #error />
              </HikariImage>
              <IconButton
                :label="t('common.remove')"
                :tooltip="false"
                variant="solid"
                tone="neutral"
                size="sm"
                class="absolute top-1 right-1 size-5 opacity-100 transition-opacity md:opacity-0 md:group-hover/thumb:opacity-100 md:focus-visible:opacity-100"
                @click.stop="removeAttachment(m.id)"
              >
                <Trash2 :size="12" />
              </IconButton>
            </Card>
          </Inline>
        </ScrollArea>
      </motion.div>
    </AnimatePresence>

    <HikariEditorOverlayHost v-if="overlayEnabled" :plugins="plugins" />
    <EditorToolbarDropdown ref="workDropdown" :editor="editor" :context="pluginContext" />

    <AnimatePresence>
      <motion.div
        v-if="active"
        key="footer"
        :initial="{ height: 0 }"
        :animate="{ height: 'auto' }"
        :exit="{ height: 0 }"
        :transition="TRANSITION"
        class="overflow-hidden"
      >
        <motion.div
          :initial="{ opacity: 0, y: 4 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ duration: 0.18, delay: 0.04, ease: EASE }"
        >
          <CommentEditorFooter
            :submitting="submitting"
            :submit-label="submitText"
            :cancel-label="cancelText"
            :show-cancel="showCancel"
            :is-empty="isEmpty && attachments.length === 0"
            :image-full="attachmentsFull"
            :char-count="charCount"
            :char-limit="charLimit"
            :over-limit="overLimit"
            :selection-empty="selectionEmpty"
            :spoiler-active="spoilerActive"
            @emoji-click="openEmojiPicker"
            @mention-click="openMentionPicker"
            @spoiler-click="toggleSpoiler"
            @image-click="openMediaLibrary"
            @work-card-click="onWorkCardClick"
            @submit="trySubmit"
            @cancel="onCancel"
          />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  </Card>
</template>

<style scoped>
  .comment-editor-input :deep(.hikari-editor-surface) {
    font-size: 14px;
    line-height: 1.5;
  }
  .comment-editor-input :deep(.ProseMirror) {
    min-height: var(--editor-input-min-h);
    transition: min-height 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .comment-editor-input :deep(.ProseMirror p) {
    margin: 0;
  }
  .comment-editor-input :deep(.ProseMirror p + p) {
    margin-top: 0.85em;
  }
</style>

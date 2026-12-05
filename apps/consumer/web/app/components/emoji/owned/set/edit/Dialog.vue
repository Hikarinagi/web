<script setup lang="ts">
  import {
    Button,
    Dialog,
    DropdownMenu,
    DropdownMenuItem,
    Empty,
    Inline,
    ScrollArea,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { ImageUp, Trash2, Upload } from '@lucide/vue'
  import type { MyEmojiSet } from '~/features/emoji/composables/useMySets'

  type Emoji = MyEmojiSet['emojis'][number]

  defineOptions({ name: 'EmojiOwnedSetEditDialog' })

  const open = defineModel<boolean>('open', { required: true })
  const props = defineProps<{ set: MyEmojiSet }>()
  const emit = defineEmits<{
    replace: [updated: MyEmojiSet]
    'catalog-changed': []
  }>()

  const { confirm } = useHikariConfirm()
  const { t } = useLocaleText()
  const uploadDialogOpen = ref(false)
  const uploadDialogTarget = ref<Emoji | null>(null)
  const deletingEmojiId = ref<number | null>(null)
  const menuOpen = ref(false)
  const menuAnchor = shallowRef<HTMLElement | null>(null)
  const activeEmojiId = ref<number | null>(null)
  const activeEmoji = computed(() =>
    activeEmojiId.value !== null
      ? (props.set.emojis.find(e => e.id === activeEmojiId.value) ?? null)
      : null,
  )

  const menuBusy = computed(() => {
    const emoji = activeEmoji.value
    return !emoji || deletingEmojiId.value === emoji.id
  })

  function openCreate() {
    uploadDialogTarget.value = null
    uploadDialogOpen.value = true
  }

  function openReplace(emoji: Emoji) {
    uploadDialogTarget.value = emoji
    uploadDialogOpen.value = true
  }

  function onUploadDone(emoji: Emoji) {
    if (uploadDialogTarget.value) {
      emit('replace', {
        ...props.set,
        emojis: props.set.emojis.map(e => (e.id === emoji.id ? emoji : e)),
      })
    } else {
      emit('replace', {
        ...props.set,
        emojis: [...props.set.emojis, emoji],
        emoji_count: props.set.emoji_count + 1,
      })
    }
    emit('catalog-changed')
  }

  function onMoreClick(event: MouseEvent, emojiId: number) {
    const trigger = event.currentTarget ?? event.target
    activeEmojiId.value = emojiId
    menuAnchor.value = trigger instanceof HTMLElement ? trigger : null
    menuOpen.value = true
  }

  function confirmDeleteEmoji(emoji: Emoji) {
    confirm({
      title: t('emoji.edit.delete'),
      description: t('emoji.edit.deleteConfirm', { name: emoji.name }),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      tone: 'danger',
      onConfirm: () => performDeleteEmoji(emoji.id),
    })
  }

  async function performDeleteEmoji(emojiId: number) {
    if (deletingEmojiId.value !== null) return
    deletingEmojiId.value = emojiId
    try {
      await hikariRequest<'/api/v3/emoji/sets/{setId}/emojis/{emojiId}', 'delete'>(
        '/api/v3/emoji/sets/{setId}/emojis/{emojiId}',
        { method: 'delete', path: { setId: props.set.id, emojiId } },
      )
      emit('replace', {
        ...props.set,
        emojis: props.set.emojis.filter(e => e.id !== emojiId),
        emoji_count: props.set.emoji_count - 1,
      })
      emit('catalog-changed')
    } finally {
      deletingEmojiId.value = null
    }
  }
</script>

<template>
  <Dialog v-model:open="open" size="lg" :title="t('emoji.edit.title', { name: set.name })">
    <template #content>
      <Stack gap="sm">
        <Inline align="center" justify="between" :wrap="false">
          <Text size="xs" tone="muted">
            {{ t('emoji.edit.count', { count: set.emojis.length }) }}
          </Text>
          <Button variant="outline" tone="neutral" size="sm" @click="openCreate">
            <template #icon><Upload /></template>
            {{ t('emoji.edit.upload') }}
          </Button>
        </Inline>

        <Empty v-if="set.emojis.length === 0" :description="t('emoji.edit.empty')" />
        <ScrollArea v-else class="max-h-[60vh]">
          <Stack gap="none">
            <EmojiOwnedSetEditItem
              v-for="emoji in set.emojis"
              :key="emoji.id"
              :emoji="emoji"
              :deleting="deletingEmojiId === emoji.id"
              @more-click="onMoreClick"
            />
          </Stack>
        </ScrollArea>
      </Stack>
    </template>
  </Dialog>

  <DropdownMenu
    v-model:open="menuOpen"
    :anchor="menuAnchor"
    :label="t('emoji.edit.actions')"
    align="end"
    class="w-36"
  >
    <template #content>
      <DropdownMenuItem :disabled="menuBusy" @select="activeEmoji && openReplace(activeEmoji)">
        <template #icon><ImageUp /></template>
        {{ t('emoji.edit.replace') }}
      </DropdownMenuItem>
      <DropdownMenuItem
        tone="danger"
        :disabled="menuBusy"
        @select="activeEmoji && confirmDeleteEmoji(activeEmoji)"
      >
        <template #icon><Trash2 /></template>
        {{ t('common.delete') }}
      </DropdownMenuItem>
    </template>
  </DropdownMenu>

  <EmojiUploadDialog
    :key="uploadDialogTarget ? `replace-${uploadDialogTarget.id}` : 'create'"
    v-model:open="uploadDialogOpen"
    :set-id="set.id"
    :set-name="set.name"
    :emoji="uploadDialogTarget"
    @done="onUploadDone"
  />
</template>

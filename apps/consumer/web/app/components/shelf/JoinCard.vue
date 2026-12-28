<script setup lang="ts">
  import { Button, Card, Checkbox, IconButton, Inline, Stack, Text } from '@hina-ui/vue'
  import { X } from '@lucide/vue'
  import type { ShelfJoin } from '~/features/shelf/useJoin'
  import type { useShelf } from '~/features/shelf/useShelf'
  import type { BookshelfShelfKey } from '~/features/space/space'

  defineOptions({ name: 'ShelfJoinCard' })

  const props = defineProps<{
    kind: BookshelfShelfKey
    shelf: ReturnType<typeof useShelf>
    join: ShelfJoin
    hidden: boolean
    saving: boolean
    ongoing: boolean
  }>()
  defineEmits<{ hide: [value: boolean] }>()

  const auth = useAuthStore()
  const { t } = useLocaleText()
  const { pending, status } = props.shelf
  const { joined, notified } = props.join
</script>

<template>
  <Card class="w-full text-start shadow-lg" data-density="compact" role="status">
    <Inline gap="sm" align="center" :wrap="false" class="min-h-12">
      <Stack gap="xs" class="min-w-0 flex-1">
        <Text size="sm" weight="semibold" truncate>
          {{
            joined
              ? t(`shelf.joined.${kind}.${status === 'PLAN' ? 'PLAN' : 'GOING'}`)
              : t('shelf.offer.title')
          }}
        </Text>
        <Checkbox
          v-if="joined"
          :model-value="hidden"
          :disabled="saving"
          size="sm"
          @update:model-value="value => $emit('hide', value === true)"
        >
          {{ t('work.status.private') }}
        </Checkbox>
        <Text v-else size="sm" tone="muted" truncate>
          {{ t(`shelf.offer.${ongoing && notified ? kind : 'resume'}`) }}
        </Text>
      </Stack>
      <template v-if="joined">
        <Button size="sm" variant="ghost" tone="neutral" :disabled="pending" @click="join.undo()">
          {{ t('common.undo') }}
        </Button>
        <Button
          size="sm"
          variant="outline"
          tone="neutral"
          :as="'a'"
          :href="`/space/${auth.user?.id}?tab=bookshelf&shelf=${kind}`"
          target="_blank"
        >
          {{ t('shelf.view') }}
        </Button>
      </template>
      <Button v-else size="sm" :loading="pending" class="shrink-0" @click="join.join()">
        {{ t('shelf.add') }}
      </Button>
      <IconButton
        :label="joined ? t('common.close') : t('shelf.mute')"
        size="sm"
        variant="ghost"
        tone="neutral"
        class="shrink-0"
        @click="join.close()"
      >
        <X />
      </IconButton>
    </Inline>
  </Card>
</template>

<script setup lang="ts">
  import {
    CloseButton,
    ContextMenu,
    ContextMenuItem,
    ContextMenuSeparator,
    Indicator,
    Inline,
    Kbd,
    Text,
  } from '@hina-ui/vue'
  import { Link2, Pin, PinOff } from '@lucide/vue'
  import { tabIcon } from '~/features/creator/tab-icons'
  import type { CreatorTab } from '~/features/creator/tabs'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'CreatorShellTabItem' })

  const props = defineProps<{ tab: CreatorTab; index: number }>()
  const store = useCreatorTabsStore()
  const actions = useCreatorTabActions()
  const { t } = useLocaleText()

  const current = computed(() => store.activeId === props.tab.id)
  const icon = computed(() => tabIcon(props.tab))
  const ids = (list: CreatorTab[]) => list.map(item => item.id)
  const others = computed(() => ids(store.tabs.filter(item => item.id !== props.tab.id)))
  const left = computed(() => ids(store.tabs.slice(0, props.index)))
  const right = computed(() => ids(store.tabs.slice(props.index + 1)))
  const clean = computed(() => ids(store.tabs.filter(item => !actions.dirty(item))))

  function auxclick(event: MouseEvent) {
    if (event.button !== 1) return
    event.preventDefault()
    if (!props.tab.pinned) actions.close(props.tab)
  }
</script>

<template>
  <Inline
    data-creator-tab
    :data-tab-id="tab.id"
    :data-pinned="tab.pinned ? 'true' : 'false'"
    gap="none"
    align="stretch"
    :wrap="false"
    :class="
      cn(
        'h-full shrink-0 border-b-2 transition-colors',
        current ? 'border-accent' : 'border-transparent hover:bg-subtle',
      )
    "
    @mousedown.middle.prevent
    @auxclick="auxclick"
  >
    <ContextMenu :label="t('creator.tab.actions', { title: tab.title })" class="h-full">
      <Inline gap="none" align="center" :wrap="false" class="h-full max-w-60 pe-1">
        <Inline
          v-tooltip="tab.title"
          as="a"
          :href="tab.path"
          role="tab"
          :aria-selected="current"
          draggable="false"
          gap="sm"
          align="center"
          :wrap="false"
          class="h-full min-w-0 ps-3 pe-1 outline-none focus-visible:bg-subtle"
          @click.prevent="actions.open(tab)"
        >
          <component
            :is="icon"
            :class="cn('size-4 shrink-0', current ? 'text-accent-text' : 'text-muted')"
            aria-hidden="true"
          />
          <Text
            as="span"
            size="sm"
            :tone="current ? undefined : 'muted'"
            :weight="current ? 'medium' : undefined"
            truncate
          >
            {{ tab.title }}
          </Text>
          <Indicator
            v-if="actions.dirty(tab)"
            tone="accent"
            size="sm"
            :label="t('common.unsavedChanges')"
          />
        </Inline>
        <Pin
          v-if="tab.pinned"
          class="mx-1 size-3.5 shrink-0 text-faint"
          :aria-label="t('creator.tab.pinned')"
          role="img"
        />
        <CloseButton
          v-else
          size="xs"
          :label="t('creator.tab.close', { title: tab.title })"
          @click="actions.close(tab)"
        />
      </Inline>
      <template #content>
        <ContextMenuItem :disabled="tab.pinned" @select="actions.close(tab)">
          {{ t('common.close') }}
          <template v-if="current" #trailing><Kbd>Alt</Kbd> <Kbd>W</Kbd></template>
        </ContextMenuItem>
        <ContextMenuItem :disabled="!others.length" @select="actions.closeMany(others)">
          {{ t('creator.tab.closeOthers') }}
        </ContextMenuItem>
        <ContextMenuItem :disabled="!left.length" @select="actions.closeMany(left)">
          {{ t('creator.tab.closeLeft') }}
        </ContextMenuItem>
        <ContextMenuItem :disabled="!right.length" @select="actions.closeMany(right)">
          {{ t('creator.tab.closeRight') }}
        </ContextMenuItem>
        <ContextMenuItem :disabled="!clean.length" @select="actions.closeMany(clean)">
          {{ t('creator.tab.closeClean') }}
        </ContextMenuItem>
        <ContextMenuItem @select="actions.closeMany(ids(store.tabs))">
          {{ t('creator.tab.closeAll') }}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem @select="actions.pin(tab.id, !tab.pinned)">
          <template #icon><PinOff v-if="tab.pinned" /><Pin v-else /></template>
          {{ tab.pinned ? t('creator.tab.unpin') : t('creator.tab.pin') }}
        </ContextMenuItem>
        <ContextMenuItem @select="actions.copy(tab)">
          <template #icon><Link2 /></template>
          {{ t('common.copyLink') }}
        </ContextMenuItem>
      </template>
    </ContextMenu>
  </Inline>
</template>

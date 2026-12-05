<script setup lang="ts">
  import { Alert, Inline, Link } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'

  defineOptions({ name: 'WikiEditorNotices' })

  const props = defineProps<{ base: string }>()
  const editor = inject(ENTRY_EDITOR)!
  const route = useRoute()
  const nav = usePageNav()
  const leftover = ref(false)
  onMounted(() => {
    leftover.value = editor.count.value > 0
  })
  watch(editor.count, next => {
    if (!next) leftover.value = false
  })

  const saved = computed(() => Number(route.query.saved) || null)
  const notice = computed({
    get: () => saved.value !== null,
    set: next => {
      if (!next) void nav.query({ saved: null, undone: null }, 'replace')
    },
  })
  const undone = computed(() => route.query.undone === '1')
  const { t } = useLocaleText()
</script>

<template>
  <Alert v-model:open="leftover" tone="info" :title="t('wiki.editor.leftover')" closable>
    <Inline gap="md">
      <Link :as="NuxtLink" :to="{ query: { ...route.query, save: '1' } }" class="text-sm">
        {{ t('wiki.editor.viewChanges') }}
      </Link>
      <Link :as="NuxtLink" :to="{ query: { ...route.query, discard: '1' } }" class="text-sm">
        {{ t('wiki.editor.discard') }}
      </Link>
    </Inline>
  </Alert>
  <Alert
    v-model:open="notice"
    :tone="undone ? 'neutral' : 'success'"
    :title="undone ? t('wiki.editor.undone') : t('common.saved')"
    closable
  >
    <Inline gap="md">
      <Link :as="NuxtLink" :to="`/create/wiki/changes/${saved}`" class="text-sm">
        {{ t('wiki.editor.viewSaved') }}
      </Link>
      <Link
        v-if="!undone"
        :as="NuxtLink"
        :to="{ path: props.base, query: { ...route.query, panel: 'undo', edit: String(saved) } }"
        class="text-sm"
      >
        {{ t('common.undo') }}
      </Link>
    </Inline>
  </Alert>
</template>

<script setup lang="ts">
  import {
    Button,
    Divider,
    Empty,
    Inline,
    Link,
    Panel,
    SearchInput,
    SegmentedControl,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { Plus } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { describeFound, type WikiSearchItem } from '~/features/wiki/entries'

  defineOptions({ name: 'WikiNewLookup' })

  type Kind = 'GAME' | 'SERIES' | 'PERSON' | 'ORGANIZATION'

  const emit = defineEmits<{ create: [type: Kind, name: string] }>()
  const route = useRoute()
  const nav = usePageNav()
  const { typeName } = useWikiDefinitions()
  const { t } = useLocaleText()
  const KINDS: Kind[] = ['GAME', 'SERIES', 'PERSON', 'ORGANIZATION']
  const kinds = computed(() => KINDS.map(value => ({ value, label: t(`wiki.new.kind.${value}`) })))

  const type = computed<Kind>(() => KINDS.find(item => item === route.query.type) ?? 'GAME')
  const name = ref(typeof route.query.q === 'string' ? route.query.q : '')
  const found = shallowRef<WikiSearchItem[]>([])
  const searched = ref(false)
  let sequence = 0

  function setQuery(next: { type?: Kind; q?: string }) {
    void nav.query(next, 'replace')
  }

  function pick(value: unknown) {
    const kind = KINDS.find(item => item === value)
    if (kind) setQuery({ type: kind })
  }

  watchDebounced(
    [name, type],
    async ([text, kind]) => {
      const seq = ++sequence
      const keyword = text.trim()
      setQuery({ q: keyword || undefined })
      if (!keyword) {
        found.value = []
        searched.value = false
        return
      }
      const items = await hikariRequest('/api/v3/wiki/entries', {
        query: { q: keyword.slice(0, 100), types: [kind] },
        toast: false,
      }).catch(() => [] as WikiSearchItem[])
      if (seq !== sequence) return
      found.value = items
      searched.value = true
    },
    { debounce: 300, immediate: true },
  )
</script>

<template>
  <Panel :title="t('wiki.new.lookup')">
    <Stack gap="md">
      <SegmentedControl
        :model-value="type"
        :options="kinds"
        size="sm"
        :aria-label="t('wiki.new.type')"
        class="self-start"
        @update:model-value="pick"
      />
      <SearchInput v-model="name" :placeholder="t('wiki.new.name')" />
      <Empty
        v-if="searched && !found.length"
        :title="t('wiki.new.notFound', { name: name.trim() })"
      />
      <Stack v-else-if="found.length" gap="none">
        <template v-for="(item, index) in found" :key="item.id">
          <Divider v-if="index" />
          <Inline gap="sm" align="baseline" justify="between" :wrap="false" class="py-2.5">
            <Link
              :as="NuxtLink"
              :to="`/entries/${item.id}/edit`"
              lang="ja"
              class="min-w-0 truncate text-sm"
            >
              {{ item.label }}
            </Link>
            <Text as="span" size="sm" tone="muted" class="max-w-1/2 shrink-0" truncate>
              {{ describeFound(item, typeName(item.type)) }}
            </Text>
          </Inline>
        </template>
      </Stack>
      <Button
        v-if="searched"
        variant="outline"
        tone="neutral"
        size="sm"
        class="self-start"
        @click="emit('create', type, name.trim())"
      >
        <template #icon><Plus /></template>
        {{ t('wiki.editor.createNamed', { name: name.trim() }) }}
      </Button>
    </Stack>
  </Panel>
</template>

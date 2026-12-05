<script setup lang="ts">
  import {
    Alert,
    Autocomplete,
    Button as HnButton,
    Inline,
    Stack,
    Text,
    type AutocompleteOption,
  } from '@hina-ui/vue'
  import { Plus, Search } from '@lucide/vue'
  import type { ApiData } from '@hikarinagi/api-contract/v3'
  import { TAG_REJECT_ACTIONS, TAG_REJECT_LABELS, tagKey } from '~/features/entry/tags'
  import type { WorkTagsControl } from '~/features/entry/useWorkTags'

  interface Option extends AutocompleteOption {
    id?: number
    alias?: string | null
    count?: number
    propose?: boolean
  }

  defineOptions({ name: 'EntryTagsSearch' })
  const props = defineProps<{
    control: WorkTagsControl
    cast: { name: string; names: string[] }[]
  }>()
  defineEmits<{ go: [target: string] }>()
  const { t } = useLocaleText()

  const text = ref('')
  const listOpen = ref(false)
  const empty = { items: [], allowed: true, reject: null }
  const result = ref<{
    items: ApiData<'/api/v3/tags', 'get'>['items']
    allowed: boolean
    reject: string | null
  }>(empty)
  let sequence = 0

  watchDebounced(
    text,
    async value => {
      const current = ++sequence
      const query = value.trim()
      if (!query) {
        result.value = empty
        return
      }
      const [found, verdict] = await Promise.all([
        hikariRequest('/api/v3/tags', {
          method: 'get',
          query: { search: query, page: 1, page_size: 6 },
        }),
        props.control.check(query),
      ])
      if (current === sequence)
        result.value = { items: found.items, allowed: verdict.allowed, reject: verdict.reason }
    },
    { debounce: 200 },
  )

  const castMember = computed(() => {
    const key = tagKey(text.value)
    if (!key) return null
    return (
      props.cast.find(
        member => tagKey(member.name) === key || member.names.some(name => tagKey(name) === key),
      ) ?? null
    )
  })
  const exact = computed(() => {
    const key = tagKey(text.value)
    return result.value.items.find(
      item => tagKey(item.name) === key || (item.alias && tagKey(item.alias) === key),
    )
  })
  const reject = computed(() =>
    exact.value ? null : castMember.value ? 'cast' : (result.value.reject ?? null),
  )
  const options = computed<Option[]>(() => {
    if (!tagKey(text.value) || reject.value) return []
    const found = result.value.items.map(item => ({
      value: String(item.id),
      label: item.name,
      id: item.id,
      alias: item.alias,
      count: item.works,
    }))
    return exact.value || !result.value.allowed
      ? found
      : [{ value: '__propose__', label: text.value.trim(), propose: true }, ...found]
  })
  const notice = computed(() => {
    if (!reject.value) return null
    const label = TAG_REJECT_LABELS[reject.value]
    const body =
      reject.value === 'cast'
        ? t('entry.tags.reject.cast', { name: castMember.value?.name })
        : label
          ? t(label)
          : ''
    const action = TAG_REJECT_ACTIONS[reject.value]
    return {
      text: t('entry.tags.rejected', { text: text.value.trim(), body }),
      action: action && { label: t(action.label), target: action.target },
      tone:
        reject.value === 'opinion' || reject.value === 'comment'
          ? ('warning' as const)
          : ('info' as const),
    }
  })

  async function select({ option }: { option: Option }) {
    text.value = ''
    if (option.propose) await props.control.propose(option.label)
    else if (option.id) await props.control.voteOn({ id: option.id, name: option.label })
  }

  async function submit(value: string) {
    const hit = exact.value
    if (!tagKey(value) || reject.value || (!hit && !result.value.allowed)) return
    text.value = ''
    if (hit) await props.control.voteOn(hit)
    else await props.control.propose(value.trim())
  }
</script>

<template>
  <Stack gap="sm">
    <Autocomplete
      v-model="text"
      :open="listOpen && options.length > 0"
      :options="options"
      :get-completion="(_, context) => ({ range: [0, context.text.length], text: '' })"
      :placeholder="t('entry.tags.search')"
      :aria-label="t('entry.tags.search')"
      @update:open="listOpen = $event"
      @select="select"
      @submit="submit"
    >
      <template #leading><Search class="size-4 text-muted" /></template>
      <template #option="{ option }">
        <Inline
          v-if="option.propose"
          gap="sm"
          align="center"
          :wrap="false"
          class="text-accent-text"
        >
          <Plus class="size-4" />
          <Text weight="medium" class="text-accent-text">
            {{ t('entry.tags.propose', { name: option.label }) }}
          </Text>
        </Inline>
        <Inline v-else gap="md" align="center" justify="between" :wrap="false" class="w-full">
          <Stack gap="none" class="min-w-0">
            <Text weight="medium" truncate>{{ option.label }}</Text>
            <Text v-if="option.alias" size="xs" tone="muted" truncate>
              {{ t('entry.tags.alias', { alias: option.alias }) }}
            </Text>
          </Stack>
          <Text size="xs" tone="muted" class="shrink-0 tabular-nums">
            {{ t('common.catalog.worksCount', { count: option.count?.toLocaleString() }) }}
          </Text>
        </Inline>
      </template>
    </Autocomplete>
    <Alert :open="Boolean(notice)" :tone="notice?.tone ?? 'info'">
      {{ notice?.text }}
      <template v-if="notice?.action" #actions>
        <HnButton
          size="sm"
          variant="soft"
          tone="neutral"
          @click="$emit('go', notice!.action!.target)"
        >
          {{ notice.action.label }}
        </HnButton>
      </template>
    </Alert>
  </Stack>
</template>

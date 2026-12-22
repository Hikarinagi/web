<script setup lang="ts">
  import { NavLink, ScrollArea, SearchInput, SegmentedControl, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import type { ComponentPublicInstance } from 'vue'
  import type { GuideNavItem } from '~/features/developer/useGuide'
  import {
    isReferenceVersion,
    REFERENCE_VERSIONS,
    referencePath,
    type ReferenceVersion,
  } from '~/features/developer/versions'
  import type { ReferenceNavGroup } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperDocsNav' })

  const props = defineProps<{
    version: ReferenceVersion
    groups: ReferenceNavGroup[]
    sections: GuideNavItem[]
    scrollClass: string
  }>()
  const emit = defineEmits<{ navigate: []; change: [version: ReferenceVersion] }>()

  const { t } = useLocaleText()
  const route = useRoute()
  const keyword = ref('')
  const needle = computed(() => keyword.value.trim().toLowerCase())
  const versions = REFERENCE_VERSIONS.map(value => ({ value, label: value }))

  const sections = computed(() =>
    needle.value
      ? props.sections.filter(section => section.title.toLowerCase().includes(needle.value))
      : props.sections,
  )

  const matched = computed(() =>
    props.groups
      .map(group => ({
        ...group,
        operations: needle.value
          ? group.operations.filter(operation =>
              [operation.path, operation.summary, operation.method, ...operation.scopes]
                .join(' ')
                .toLowerCase()
                .includes(needle.value),
            )
          : group.operations,
      }))
      .filter(group => group.operations.length > 0),
  )
  const empty = computed(() => !sections.value.length && !matched.value.length)

  const toggled = ref<Record<string, boolean>>({})
  const current = computed(
    () =>
      props.groups.find(group =>
        group.operations.some(operation => operation.id === route.params.id),
      )?.tag,
  )
  const isOpen = (tag: string) =>
    needle.value !== '' || (toggled.value[tag] ?? tag === current.value)
  watch(current, tag => {
    if (tag) toggled.value = { ...toggled.value, [tag]: true }
  })

  function change(value: unknown) {
    if (isReferenceVersion(value) && value !== props.version) emit('change', value)
  }

  const field = useTemplateRef<ComponentPublicInstance>('field')
  onKeyStroke('/', event => {
    const target = event.target as HTMLElement | null
    if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
    event.preventDefault()
    unrefElement(field)?.querySelector('input')?.focus()
  })

  const list = useTemplateRef<ComponentPublicInstance>('list')
  async function reveal() {
    await nextTick()
    unrefElement(list)?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }
  onMounted(reveal)
  watch([() => route.path, () => props.groups], reveal)
</script>

<template>
  <Stack gap="md">
    <SearchInput
      ref="field"
      v-model="keyword"
      size="sm"
      autocomplete="off"
      :placeholder="t('developer.docs.search')"
      :aria-label="t('developer.docs.search')"
      class="w-full"
    />

    <ScrollArea :class="scrollClass" :shadow="false">
      <Stack ref="list" gap="xl">
        <Text v-if="empty" size="sm" tone="muted" class="px-2 py-6 text-center">
          {{ t('developer.docs.empty') }}
        </Text>

        <Stack v-if="sections.length" gap="md">
          <NavLink
            :as="NuxtLink"
            to="/developers/guide"
            :active="route.path === '/developers/guide'"
            class="font-mono text-xs font-semibold tracking-widest uppercase"
            @click="emit('navigate')"
          >
            {{ t('developer.docs.guide') }}
          </NavLink>

          <Stack gap="xs">
            <NavLink
              v-for="section in sections"
              :key="section.section"
              :as="NuxtLink"
              :to="section.path"
              :active="route.path === section.path"
              @click="emit('navigate')"
            >
              {{ section.title }}
            </NavLink>
          </Stack>
        </Stack>

        <Stack gap="md">
          <Stack gap="sm">
            <NavLink
              :as="NuxtLink"
              :to="referencePath(version)"
              :active="route.path === referencePath(version)"
              class="font-mono text-xs font-semibold tracking-widest uppercase"
              @click="emit('navigate')"
            >
              {{ t('developer.docs.reference') }}
            </NavLink>
            <SegmentedControl
              :model-value="version"
              :options="versions"
              size="sm"
              block
              :aria-label="t('developer.docs.version')"
              class="font-mono"
              @update:model-value="change"
            />
          </Stack>

          <DeveloperDocsNavGroup
            v-for="group in matched"
            :key="`${version}-${group.tag}`"
            :group
            :version
            :open="isOpen(group.tag)"
            @update:open="toggled = { ...toggled, [group.tag]: $event }"
            @navigate="emit('navigate')"
          />
        </Stack>
      </Stack>
    </ScrollArea>
  </Stack>
</template>

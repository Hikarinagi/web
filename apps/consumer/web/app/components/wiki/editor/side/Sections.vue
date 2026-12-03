<script setup lang="ts">
  import { Tabs, TabsList, TabsTrigger } from '@hina-ui/vue'

  defineOptions({ name: 'WikiEditorSideSections' })

  const props = defineProps<{ root: HTMLElement | null; viewport: HTMLElement | null }>()
  const { t } = useLocaleText()
  const sections = shallowRef<{ id: string; title: string; element: HTMLElement }[]>([])
  const current = ref<string>()

  function collect() {
    const root = props.root
    if (!root) {
      sections.value = []
      return
    }
    sections.value = Array.from(root.querySelectorAll<HTMLElement>('[data-section]'))
      .filter(element => !root.contains(element.parentElement?.closest('[data-section]') ?? null))
      .map((element, index) => ({
        id: String(index),
        title: element.dataset.section ?? '',
        element,
      }))
    spy()
  }

  function spy() {
    const viewport = props.viewport
    if (!viewport) return
    const top = viewport.getBoundingClientRect().top
    let found = sections.value[0]?.id
    for (const section of sections.value)
      if (section.element.getBoundingClientRect().top - top <= 8) found = section.id
    current.value = found
  }

  function jump(id: string | undefined) {
    const viewport = props.viewport
    const section = sections.value.find(item => item.id === id)
    if (!viewport || !section) return
    current.value = section.id
    viewport.scrollTo({
      top:
        viewport.scrollTop +
        section.element.getBoundingClientRect().top -
        viewport.getBoundingClientRect().top,
      behavior: 'smooth',
    })
  }

  useMutationObserver(() => props.root, collect, { childList: true, subtree: true })
  watch(() => props.root, collect, { flush: 'post' })
  useEventListener(
    () => props.viewport,
    'scroll',
    () => requestAnimationFrame(spy),
    {
      passive: true,
    },
  )
</script>

<template>
  <Tabs
    v-if="sections.length > 1"
    :model-value="current"
    variant="underline"
    size="sm"
    class="shrink-0 border-b border-line"
    @update:model-value="jump"
  >
    <TabsList :label="t('wiki.side.sections')" class="px-2">
      <TabsTrigger v-for="section in sections" :key="section.id" :value="section.id">
        {{ section.title }}
      </TabsTrigger>
    </TabsList>
  </Tabs>
</template>

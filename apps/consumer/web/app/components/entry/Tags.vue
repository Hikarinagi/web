<script setup lang="ts">
  import { Button as HnButton, Chip, Inline, Stack, Text } from '@hina-ui/vue'
  import { Eye, Plus } from '@lucide/vue'
  import type { WorkTag, WorkTagResource } from '~/features/entry/tags'
  import { useWorkTags } from '~/features/entry/useWorkTags'

  defineOptions({ name: 'EntryTags' })
  const props = defineProps<{
    resource: WorkTagResource
    workId: number
    tags: { likes: number; tag: { id: number; name: string; spoiler: boolean } }[]
    tagRoute: (id: number) => string
    cast: { name: string; names: string[] }[]
    castSection: string
  }>()

  const COLLAPSED = 12
  const control = useWorkTags(props.resource, props.workId, props.tags)
  const { shown, spoilers } = control
  const open = ref(false)
  const all = ref(false)
  const reveal = ref(false)
  const listed = computed(() => [...shown.value, ...(reveal.value ? spoilers.value : [])])
  const visible = computed(() => (all.value ? listed.value : listed.value.slice(0, COLLAPSED)))
  const { t } = useLocaleText()
  const hint = (tag: WorkTag) =>
    tag.proposed ? t('entry.tags.private') : t('entry.tags.likes', { count: tag.likes })
</script>

<template>
  <Stack gap="sm">
    <Inline justify="between" align="center">
      <Text size="sm" tone="muted">{{ t('common.tags') }}</Text>
      <IconButton
        :label="t('entry.tags.add')"
        login-required
        size="sm"
        variant="ghost"
        tone="neutral"
        @click="open = true"
      >
        <Plus />
      </IconButton>
    </Inline>
    <Inline v-if="listed.length || spoilers.length" gap="xs">
      <template v-for="tag in visible" :key="`${tag.proposed ? 'proposal' : 'tag'}-${tag.id}`">
        <Chip
          v-if="tag.proposed"
          v-tooltip="hint(tag)"
          size="sm"
          variant="outline"
          class="border-dashed"
        >
          {{ tag.name }}
        </Chip>
        <NuxtLink v-else v-slot="{ href, navigate }" :to="tagRoute(tag.id)" custom>
          <Chip
            v-tooltip="hint(tag)"
            as="a"
            :href="href"
            size="sm"
            variant="soft"
            @click="navigate"
          >
            {{ tag.name }}
          </Chip>
        </NuxtLink>
      </template>
      <HnButton
        v-if="listed.length > COLLAPSED"
        variant="ghost"
        tone="neutral"
        size="sm"
        @click="all = !all"
      >
        {{ all ? t('common.collapse') : t('common.allCount', { count: listed.length }) }}
      </HnButton>
      <HnButton
        v-if="spoilers.length && !reveal"
        variant="ghost"
        tone="neutral"
        size="sm"
        @click="reveal = true"
      >
        <template #icon><Eye /></template>
        {{ t('entry.tags.revealSpoilers', { count: spoilers.length }) }}
      </HnButton>
    </Inline>
    <EntryTagsDialog
      v-model:open="open"
      :control="control"
      :resource="resource"
      :work-id="workId"
      :cast="cast"
      :cast-section="castSection"
    />
  </Stack>
</template>

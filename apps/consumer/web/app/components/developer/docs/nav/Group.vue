<script setup lang="ts">
  import {
    Button,
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    DisclosureIcon,
    Inline,
    NavLink,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { methodClass, referenceTagTitle } from '~/features/developer/referenceLabels'
  import { referencePath, type ReferenceVersion } from '~/features/developer/versions'
  import type { ReferenceNavGroup } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperDocsNavGroup' })
  defineProps<{ group: ReferenceNavGroup; version: ReferenceVersion }>()
  const open = defineModel<boolean>('open', { required: true })
  const emit = defineEmits<{ navigate: [] }>()

  const route = useRoute()
</script>

<template>
  <Collapsible v-model:open="open">
    <Stack gap="xs">
      <Inline gap="xs" align="center" :wrap="false" class="pe-2">
        <CollapsibleTrigger as-child>
          <Button variant="ghost" tone="neutral" size="sm" class="min-w-0 flex-1 justify-start">
            <template #icon><DisclosureIcon direction="end" /></template>
            {{ referenceTagTitle(group.tag) }}
          </Button>
        </CollapsibleTrigger>
        <Text as="span" size="xs" tone="muted" class="shrink-0 font-mono tabular-nums">
          {{ group.operations.length }}
        </Text>
      </Inline>

      <CollapsibleContent>
        <Stack gap="xs">
          <NavLink
            v-for="operation in group.operations"
            :key="operation.id"
            :as="NuxtLink"
            :to="referencePath(version, operation.id)"
            :active="route.path === referencePath(version, operation.id)"
            class="min-w-0 [&_[data-hn-label]]:min-w-0 [&_[data-hn-label]]:truncate"
            @click="emit('navigate')"
          >
            <template #icon>
              <Text
                as="span"
                size="xs"
                weight="semibold"
                class="w-13 shrink-0 font-mono"
                :class="methodClass(operation.method)"
              >
                {{ operation.method }}
              </Text>
            </template>
            {{ operation.summary }}
          </NavLink>
        </Stack>
      </CollapsibleContent>
    </Stack>
  </Collapsible>
</template>

<script setup lang="ts">
  import { List, ListItem, Stack, Text } from '@hina-ui/vue'
  import { MANGA_START, MANGA_WAYS, NOVEL_WAYS } from '~/features/contribute/ways'

  const props = defineProps<{ kind: 'novel' | 'manga' }>()
  const { t } = useLocaleText()

  const ways = computed(() => (props.kind === 'manga' ? MANGA_WAYS : NOVEL_WAYS))
</script>

<template>
  <Stack gap="sm" class="text-fg">
    <Text size="sm">
      {{ kind === 'manga' ? t('contribute.ways.manga') : t('contribute.ways.novel') }}
    </Text>
    <List>
      <ListItem v-for="way in ways" :key="way.label">
        <Text size="sm">
          <Text as="span" size="sm" weight="medium">{{
            t('contribute.ways.label', { label: t(way.label) })
          }}</Text
          >{{ t(way.text) }}
        </Text>
      </ListItem>
    </List>
    <Text v-if="kind === 'manga'" size="sm">{{ t(MANGA_START) }}</Text>
  </Stack>
</template>

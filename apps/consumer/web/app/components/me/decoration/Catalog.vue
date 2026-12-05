<script setup lang="ts">
  import { Button, Card, SegmentedControl, SimpleGrid, Stack, Tag, Text } from '@hina-ui/vue'
  import type { ShopDecoration } from '~/features/space/useDecoration'
  import type { CurrentUser } from '~/types/auth'

  defineOptions({ name: 'MeDecorationCatalog' })

  const props = defineProps<{
    me: CurrentUser
    frames: ShopDecoration[]
    badges: ShopDecoration[]
    ownedIds: Set<number>
  }>()
  const emit = defineEmits<{ buy: [ShopDecoration] }>()

  const { t } = useLocaleText()
  const type = ref<'AVATAR_FRAME' | 'BADGE'>('AVATAR_FRAME')
  const CATEGORIES = [
    { key: 'PERMANENT', label: t('me.decoration.category.PERMANENT') },
    { key: 'ACHIEVEMENT', label: t('me.decoration.category.ACHIEVEMENT') },
    { key: 'LIMITED', label: t('me.decoration.category.LIMITED') },
  ] as const

  const activeItems = computed(() => (type.value === 'AVATAR_FRAME' ? props.frames : props.badges))
  const groups = computed(() =>
    CATEGORIES.map(category => ({
      ...category,
      items: activeItems.value.filter(item => item.category === category.key),
    })).filter(group => group.items.length),
  )

  function acquireHint(item: ShopDecoration) {
    if (item.category === 'ACHIEVEMENT') return t('me.decoration.locked')
    if (item.category === 'LIMITED') return t('me.decoration.category.LIMITED')
    return t('me.decoration.notForSale')
  }

  const typeOptions = [
    { label: t('me.decoration.frames'), value: 'AVATAR_FRAME' },
    { label: t('me.decoration.badges'), value: 'BADGE' },
  ]

  function onType(value: string | number | undefined) {
    if (value === 'AVATAR_FRAME' || value === 'BADGE') type.value = value
  }
</script>

<template>
  <Stack gap="lg">
    <SegmentedControl
      :model-value="type"
      :options="typeOptions"
      size="sm"
      :aria-label="t('me.decoration.type')"
      class="self-start"
      @update:model-value="onType"
    />

    <Stack v-for="group in groups" :key="group.key" gap="sm">
      <Text size="sm" weight="medium" tone="muted">{{ group.label }}</Text>
      <SimpleGrid min="10rem" gap="sm">
        <Card v-for="item in group.items" :key="item.id" :padded="false" class="relative">
          <MeDecorationTile :me="me" :decoration="item">
            <template #footer>
              <Tag v-if="ownedIds.has(item.id)" pill>{{ t('common.owned') }}</Tag>
              <Button
                v-else-if="item.price != null"
                size="sm"
                variant="soft"
                tone="neutral"
                @click="emit('buy', item)"
              >
                <template #icon><HikariPoint aria-hidden="true" /></template>
                {{ item.price }}
              </Button>
              <Tag v-else pill>{{ acquireHint(item) }}</Tag>
            </template>
          </MeDecorationTile>
          <MeDecorationInfo :decoration="item" class="absolute top-1.5 right-1.5 z-20" />
        </Card>
      </SimpleGrid>
    </Stack>

    <Text v-if="!groups.length" size="sm" tone="muted">{{ t('me.decoration.emptyCatalog') }}</Text>
  </Stack>
</template>

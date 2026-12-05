<script setup lang="ts">
  import { Panel, Stack } from '@hina-ui/vue'
  import { useDecoration, type DecorationData } from '~/features/space/useDecoration'
  import type { CurrentUser } from '~/types/auth'

  defineOptions({ name: 'MeDecorationPanel' })

  const props = defineProps<{
    me: CurrentUser
    data: DecorationData | null
    refresh: () => Promise<unknown>
  }>()

  const {
    points,
    ownedFrames,
    ownedBadges,
    catalogFrames,
    catalogBadges,
    ownedIds,
    selectedFrameId,
    selectedFrame,
    selectedBadgeIds,
    selectedBadges,
    equippingFrame,
    equippingBadges,
    badgeLimit,
    equipFrame,
    toggleBadge,
    purchase,
  } = useDecoration(() => props.data, props.refresh)
  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="lg">
    <MeDecorationPreview
      :me="me"
      :frame="selectedFrame"
      :badges="selectedBadges"
      :points="points"
    />

    <Panel :title="t('me.decoration.frames')">
      <MeDecorationOwnedGrid
        :me="me"
        :items="ownedFrames"
        :selected-id="selectedFrameId"
        :equipping="equippingFrame"
        @equip="equipFrame"
      />
    </Panel>

    <Panel
      :title="t('me.decoration.badges')"
      :description="
        t('me.decoration.badgeLimit', { limit: badgeLimit, count: selectedBadgeIds.length })
      "
    >
      <MeDecorationBadgeGrid
        :me="me"
        :items="ownedBadges"
        :selected-ids="selectedBadgeIds"
        :equipping="equippingBadges"
        :limit="badgeLimit"
        @toggle="toggleBadge"
      />
    </Panel>

    <Panel :title="t('me.decoration.catalog')">
      <MeDecorationCatalog
        :me="me"
        :frames="catalogFrames"
        :badges="catalogBadges"
        :owned-ids="ownedIds"
        @buy="purchase"
      />
    </Panel>
  </Stack>
</template>

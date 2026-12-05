<script setup lang="ts">
  import type { ShopDecoration } from '~/features/space/useDecoration'

  defineOptions({ name: 'MeDecorationInfo' })

  defineProps<{ decoration: ShopDecoration }>()
  const { t } = useLocaleText()
</script>

<template>
  <Question
    :title="decoration.name"
    :tooltip="t('common.explanation')"
    :aria-label="t('me.decoration.infoLabel')"
  >
    <DecorationDetailContent :decoration="decoration" />
  </Question>
</template>

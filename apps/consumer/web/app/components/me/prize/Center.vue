<script setup lang="ts">
  import { Empty, Stack } from '@hina-ui/vue'
  import type { PrizesPageData } from '~~/server/api/pages/me/prizes.get'
  import { usePrizeResults } from '~/features/lottery/composables/usePrizeResults'

  const props = defineProps<{ initial: PrizesPageData }>()

  const { t } = useLocaleText()
  const { displayed, pending, reload } = usePrizeResults(props.initial)
</script>

<template>
  <Stack gap="md">
    <template v-if="displayed.list.items.length">
      <MePrizeCard
        v-for="item in displayed.list.items"
        :key="item.id"
        :item="item"
        @changed="reload"
      />
    </template>
    <Empty v-else :title="t('lottery.noPrizes')" />
    <Paginator :meta="displayed.list.meta" :loading="pending" route="push" />
  </Stack>
</template>

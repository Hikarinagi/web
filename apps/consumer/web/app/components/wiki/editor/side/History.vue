<script setup lang="ts">
  import { Empty, Stack } from '@hina-ui/vue'
  import { ENTRY_PAGE } from '~/features/wiki/editor/page'

  defineOptions({ name: 'WikiEditorSideHistory' })

  const page = inject(ENTRY_PAGE)!
  const { t } = useLocaleText()
</script>

<template>
  <Empty v-if="!page.history.value.length" :title="t('wiki.history.empty')" />
  <Stack v-else gap="none">
    <WikiEditorSideHistoryRow
      v-for="change in page.history.value"
      :key="change.id"
      :change="change"
    />
  </Stack>
</template>

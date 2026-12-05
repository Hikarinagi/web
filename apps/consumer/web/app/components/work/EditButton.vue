<script setup lang="ts">
  import { IconButton } from '@hina-ui/vue'
  import { SquarePen } from '@lucide/vue'
  import { NuxtLink } from '#components'
  import { getRevisionEditPath, type WorkResourceSlug } from '~/features/revision/resources'

  const props = defineProps<{
    resourceType: WorkResourceSlug
    resourceId: number
  }>()

  const to = computed(() => getRevisionEditPath(props.resourceType, props.resourceId))
  const { t } = useLocaleText()
</script>

<template>
  <IconButton :as="NuxtLink" :to="to" target="_blank" :label="t('work.edit')" side="bottom">
    <SquarePen />
  </IconButton>
</template>

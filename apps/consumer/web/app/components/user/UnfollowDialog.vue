<script setup lang="ts">
  import { AlertDialog } from '@hina-ui/vue'

  defineOptions({ name: 'UserUnfollowDialog' })

  const props = defineProps<{ confirm: () => Promise<void> }>()
  const open = defineModel<boolean>('open', { required: true })
  const { t } = useLocaleText()
</script>

<template>
  <AlertDialog
    v-model:open="open"
    :title="t('common.unfollow')"
    :description="t('user.unfollow.description')"
    :confirm-text="t('common.unfollow')"
    :cancel-text="t('common.thinkAgain')"
    @confirm="props.confirm"
  />
</template>

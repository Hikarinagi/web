<script setup lang="ts">
  import { Button, Dialog, Stack, Text } from '@hina-ui/vue'
  import { LogOut, ShieldCheck } from '@lucide/vue'

  const { visible, pending, pendingScope, submit } = useLogout()
  const { t } = useLocaleText()
</script>

<template>
  <Dialog v-model:open="visible" :title="t('auth.logout.title')" size="sm" :locked="pending">
    <template #content>
      <Stack gap="sm">
        <Text tone="muted" size="sm">{{ t('auth.logout.scope') }}</Text>

        <Button
          block
          autofocus
          size="lg"
          class="h-auto justify-start py-3"
          :loading="pendingScope === 'global'"
          :disabled="pending"
          @click="submit('global')"
        >
          <template #icon>
            <ShieldCheck />
          </template>
          <Stack gap="none" align="start" class="min-w-0">
            <Text as="span" weight="medium" class="text-inherit">
              {{ t('auth.logout.global') }}
            </Text>
            <Text as="span" size="xs" class="text-inherit opacity-80">
              {{ t('auth.logout.globalHint') }}
            </Text>
          </Stack>
        </Button>

        <Button
          block
          variant="outline"
          tone="neutral"
          size="lg"
          class="h-auto justify-start py-3"
          :loading="pendingScope === 'local'"
          :disabled="pending"
          @click="submit('local')"
        >
          <template #icon>
            <LogOut />
          </template>
          <Stack gap="none" align="start" class="min-w-0">
            <Text as="span" weight="medium" class="text-inherit">
              {{ t('auth.logout.local') }}
            </Text>
            <Text as="span" size="xs" tone="muted">{{ t('auth.logout.localHint') }}</Text>
          </Stack>
        </Button>
      </Stack>
    </template>
  </Dialog>
</template>

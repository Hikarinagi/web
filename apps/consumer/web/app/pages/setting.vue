<script setup lang="ts">
  import { Flex, Heading, Stack, Text } from '@hina-ui/vue'
  import { ME_KEY } from '~/features/space/me-context'

  defineOptions({ name: 'PageSpaceSetting' })
  definePageMeta({ layout: 'default', middleware: 'auth' })

  const auth = useAuthStore()
  const { t } = useLocaleText()

  const { data } = await useHikariApiData('/api/pages/setting', { fatal: true })

  const me = computed(() => data.value!.me)
  provide(ME_KEY, me)

  watch(
    () => auth.user,
    nextUser => {
      if (!data.value || !nextUser || data.value.me.id !== nextUser.id) return
      data.value = { ...data.value, me: nextUser }
    },
  )

  useHikariSeoMeta({ title: () => t('common.settings'), appendSiteName: true })
</script>

<template>
  <Stack v-if="data" gap="lg" class="py-8">
    <Stack as="header" gap="xs">
      <Heading :level="1" size="2xl" class="font-bold">{{ t('common.settings') }}</Heading>
      <Text v-if="!auth.banned" size="sm" tone="muted">{{ t('setting.description') }}</Text>
    </Stack>

    <Flex direction="col" gap="lg" class="lg:flex-row lg:items-start lg:gap-8">
      <Stack
        v-if="!auth.banned"
        as="aside"
        gap="none"
        class="lg:sticky lg:top-[calc(var(--app-header-height)+1.5rem)] lg:w-56 lg:shrink-0"
      >
        <SpaceSettingNav />
      </Stack>

      <Stack gap="none" class="min-w-0 flex-1">
        <NuxtPage />
      </Stack>
    </Flex>
  </Stack>
</template>

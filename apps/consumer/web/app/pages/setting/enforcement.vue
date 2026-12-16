<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { EnforcementPageData } from '~~/server/api/pages/setting/enforcement.get'
  import { enforcementBff, readEnforcementQuery } from '~/features/space/enforcements'
  import { ME_KEY } from '~/features/space/me-context'

  defineOptions({ name: 'PageSpaceSettingEnforcement' })

  const route = useRoute()
  const me = inject(ME_KEY)!
  const { data } = await useHikariApiData<EnforcementPageData>(
    enforcementBff(readEnforcementQuery(route.query)),
    { fatal: true, watch: false },
  )
</script>

<template>
  <Stack v-if="data" gap="lg">
    <SpaceSettingEnforcementAccount v-if="data.summary.account" :item="data.summary.account" />
    <SpaceSettingEnforcementList :initial="data" :user-id="me.id" />
  </Stack>
</template>

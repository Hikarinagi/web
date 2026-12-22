<script setup lang="ts">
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
  <SpaceSettingEnforcementList
    v-if="data"
    :initial="data"
    :user-id="me.id"
    :banned="me.status === 'BANNED'"
  />
</template>

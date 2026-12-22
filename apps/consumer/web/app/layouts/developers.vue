<script setup lang="ts">
  import { useGuideNav } from '~/features/developer/useGuide'
  import { useReferenceNav } from '~/features/developer/useReferenceNav'

  const { version, groups, change, nav } = useReferenceNav()
  const guide = useGuideNav()
  const sections = guide.data
  await Promise.all([nav, guide])
</script>

<template>
  <NuxtLayout name="default">
    <DeveloperDocsShell :version :groups :sections="sections ?? []" @change="change">
      <slot />
    </DeveloperDocsShell>
  </NuxtLayout>
</template>

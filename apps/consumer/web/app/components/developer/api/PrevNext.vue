<script setup lang="ts">
  import { PrevNext, PrevNextLink } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { referencePath, type ReferenceVersion } from '~/features/developer/versions'
  import type { ReferenceEntry } from '~~/server/features/developer/reference'

  defineOptions({ name: 'DeveloperApiPrevNext' })
  defineProps<{
    version: ReferenceVersion
    prev: ReferenceEntry | null
    next: ReferenceEntry | null
  }>()
</script>

<template>
  <PrevNext>
    <PrevNextLink v-if="prev" :as="NuxtLink" :to="referencePath(version, prev.id)" direction="prev">
      {{ prev.summary }}
    </PrevNextLink>
    <PrevNextLink v-if="next" :as="NuxtLink" :to="referencePath(version, next.id)" direction="next">
      {{ next.summary }}
    </PrevNextLink>
  </PrevNext>
</template>

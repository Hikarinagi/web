<script setup lang="ts">
  import { Link } from '@hina-ui/vue'
  import { NuxtLink } from '#components'
  import { ArrowRight } from '@lucide/vue'
  import type { ClassValue } from 'clsx'
  import { cn } from '~/utils/cn'

  defineOptions({
    name: 'HikariViewAllLink',
    inheritAttrs: false,
  })

  defineProps<{
    to: string
    iconClass?: ClassValue
  }>()

  const attrs = useAttrs()
  const { t } = useLocaleText()

  const rootClass = computed(() =>
    cn(
      'group inline-flex shrink-0 items-center gap-1 text-sm font-medium',
      attrs.class as ClassValue,
    ),
  )

  const forwardedAttrs = computed(() => {
    const { class: _class, ...rest } = attrs
    return rest
  })
</script>

<template>
  <Link :as="NuxtLink" :to="to" v-bind="forwardedAttrs" :class="rootClass">
    <slot>{{ t('common.viewAll') }}</slot>
    <ArrowRight :class="cn('size-4 transition-transform group-hover:translate-x-0.5', iconClass)" />
  </Link>
</template>

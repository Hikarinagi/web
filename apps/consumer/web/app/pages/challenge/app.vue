<script setup lang="ts">
  defineOptions({ name: 'ChallengeAppPage' })
  definePageMeta({
    layout: false,
    middleware: to => {
      const { theme } = to.query
      if (theme === 'dark' || theme === 'light') to.meta.colorMode = theme
    },
  })

  const route = useRoute()
  const { t } = useLocaleText()

  useHikariSeoMeta({ title: t('challenge.title'), noindex: true })
  useHead({ bodyAttrs: { class: 'bg-transparent!' } })
</script>

<template>
  <ChallengeSolver :endpoint="String(route.query.endpoint ?? '')" />
</template>

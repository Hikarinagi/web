<script setup lang="ts">
  defineOptions({ name: 'DeveloperLandingFlow' })

  const { t } = useLocaleText()

  const SOURCE = `flowchart LR
    A([${t('developer.landing.flow.create')}]):::start --> B[${t('developer.landing.flow.catalogScope')}]:::app
    B --> C[${t('developer.landing.flow.appToken')}]:::app --> D[${t('developer.landing.flow.callOpen')}]:::app
    A --> E[${t('developer.landing.flow.configure')}]:::user
    E --> F[${t('developer.landing.flow.guide')}]:::user --> G[${t('developer.landing.flow.userToken')}]:::user --> H[${t('developer.landing.flow.act')}]:::user`

  const ALT = t('developer.landing.flow.alt')
</script>

<template>
  <MermaidDiagram :source="SOURCE" :alt="ALT" />
</template>

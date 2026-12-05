<script setup lang="ts">
  import { Tabs, TabsContent, TabsList, TabsTrigger, Text } from '@hina-ui/vue'
  import type { GalgameDownloadsPageData } from '~~/server/api/pages/galgames/[id]/downloads.get'

  defineOptions({ name: 'GalgameDownloadsTabs' })
  const props = defineProps<{
    downloads: GalgameDownloadsPageData['downloads']
    patches: GalgameDownloadsPageData['patches']
  }>()

  const { t } = useLocaleText()
  const patchCount = computed(() =>
    props.patches ? props.patches.translation.length + props.patches.other.length : null,
  )
</script>

<template>
  <Tabs default-value="game" size="lg">
    <TabsList :label="t('galgame.downloads.tabs.label')">
      <TabsTrigger value="game">
        {{ t('galgame.downloads.tabs.game') }}
        <Text v-if="downloads" as="span" size="sm" tone="muted" class="tabular-nums">
          {{ downloads.resources.length }}
        </Text>
      </TabsTrigger>
      <TabsTrigger value="patch">
        {{ t('galgame.downloads.tabs.patch') }}
        <Text v-if="patchCount !== null" as="span" size="sm" tone="muted" class="tabular-nums">
          {{ patchCount }}
        </Text>
      </TabsTrigger>
    </TabsList>

    <TabsContent value="game" class="pt-6">
      <GalgameDownloadsGameList :downloads="downloads" />
    </TabsContent>
    <TabsContent value="patch" class="pt-6">
      <GalgameDownloadsPatchList :patches="patches" />
    </TabsContent>
  </Tabs>
</template>

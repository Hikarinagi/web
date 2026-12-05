<script setup lang="ts">
  import { Button, Inline, Stack } from '@hina-ui/vue'
  import type { AppPageData } from '~~/server/api/pages/app.get'

  defineOptions({ name: 'AppDownloadButtons' })

  const props = defineProps<{ release: AppPageData['release']; downloadable: boolean }>()

  const { t } = useLocaleText()
  const groups = computed(() => {
    const android =
      props.release.android?.find(item => item.abi === 'arm64-v8a') ?? props.release.android?.[0]

    return [
      [
        {
          key: 'android',
          icon: 'simple-icons:android',
          name: t('app.download.android'),
          target: android,
        },
      ],
      [
        {
          key: 'ios',
          icon: 'simple-icons:apple',
          name: t('app.download.ios'),
          target: props.release.ios ?? undefined,
        },
        {
          key: 'ohos',
          icon: 'simple-icons:huawei',
          name: t('app.download.ohos'),
          target: props.release.ohos ?? undefined,
        },
      ],
    ]
  })

  function sizeLabel(size: number) {
    return size > 0 ? `${(size / 1e6).toFixed(1)} MB` : ''
  }
</script>

<template>
  <Stack gap="sm" align="center" class="lg:items-start">
    <Inline
      v-for="group in groups"
      :key="group[0]?.key"
      gap="sm"
      justify="center"
      class="lg:justify-start"
    >
      <template v-for="platform in group" :key="platform.key">
        <Button
          v-if="platform.target && downloadable"
          as="a"
          :href="platform.target.url"
          download
          :variant="platform.key === 'android' ? 'solid' : 'outline'"
          :tone="platform.key === 'android' ? 'accent' : 'neutral'"
        >
          <template #icon>
            <Icon :name="platform.icon" />
          </template>
          {{ `${platform.name} ${sizeLabel(platform.target.size)}` }}
        </Button>

        <Inline v-else v-tooltip="t('app.download.comingSoon')" as="span" gap="none" :wrap="false">
          <Button
            disabled
            :variant="platform.key === 'android' ? 'solid' : 'outline'"
            :tone="platform.key === 'android' ? 'accent' : 'neutral'"
          >
            <template #icon>
              <Icon :name="platform.icon" />
            </template>
            {{ platform.name }}
          </Button>
        </Inline>
      </template>
    </Inline>
  </Stack>
</template>

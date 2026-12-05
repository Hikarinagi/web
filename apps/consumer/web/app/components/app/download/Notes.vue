<script setup lang="ts">
  import { Button, Inline, Popover, Stack, Tag, Text } from '@hina-ui/vue'
  import type { AppPageData } from '~~/server/api/pages/app.get'

  defineOptions({ name: 'AppDownloadNotes' })

  const props = defineProps<{ release: AppPageData['release']; downloadable: boolean }>()

  const others = computed(() =>
    (props.release.android ?? []).filter(item => item.abi !== 'arm64-v8a').slice(0, 4),
  )
  const ios = computed(() => props.release.ios ?? null)
  const ohos = computed(() => props.release.ohos ?? null)

  const { t } = useLocaleText()
  const iosSteps = [
    t('app.sideload.ios.install'),
    t('app.sideload.ios.load'),
    t('app.sideload.ios.trust'),
  ]
  const ohosSteps = [
    t('app.sideload.ohos.developerMode'),
    t('app.sideload.ohos.usbDebugging'),
    t('app.sideload.ohos.assistant'),
    t('app.sideload.ohos.install'),
  ]
  const ohosHints = [t('app.sideload.ohos.version'), t('app.sideload.ohos.validity')]

  function sizeLabel(size: number) {
    return size > 0 ? `${(size / 1e6).toFixed(1)} MB` : ''
  }

  const buildLabels = computed(() => {
    const manifest = props.release
    if (!manifest) return []
    if (manifest.channel === 'release') return [`v${manifest.version}`]

    return [
      manifest.build_number ? `#${manifest.build_number}` : '',
      manifest.commit?.slice(0, 7) ?? '',
    ].filter(Boolean)
  })
</script>

<template>
  <Inline gap="sm" justify="center" class="lg:justify-start">
    <Tag v-for="label in buildLabels" :key="label" class="font-mono">{{ label }}</Tag>

    <Popover v-if="others.length" :padded="false" class="p-1.5">
      <Button variant="link" tone="neutral" size="sm" :disabled="!downloadable">
        {{ t('app.download.otherAbis') }}
      </Button>

      <template #content>
        <Stack gap="sm" class="w-60">
          <Button
            v-for="variant in others"
            :key="variant.abi"
            as="a"
            :href="variant.url"
            download
            variant="outline"
            tone="neutral"
            size="sm"
          >
            {{ variant.abi }}
            <Text v-if="variant.size > 0" as="span" size="inherit" tone="muted">
              {{ sizeLabel(variant.size) }}
            </Text>
          </Button>
        </Stack>
      </template>
    </Popover>

    <AppDownloadSideload
      v-if="!ios || !ios.signed"
      :label="t('app.sideload.ios.label')"
      :steps="iosSteps"
    />
    <AppDownloadSideload
      v-if="ohos && !ohos.signed"
      :label="t('app.sideload.ohos.label')"
      :steps="ohosSteps"
      :hints="ohosHints"
    />
  </Inline>
</template>

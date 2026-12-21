<script setup lang="ts">
  import { Center, LineClamp, SegmentedControl, Tag, Text } from '@hina-ui/vue'
  import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'
  import { getRevisionEditPath } from '~/features/revision/resources'

  defineOptions({ name: 'GalgameIntro' })
  const props = defineProps<{
    galgame: GalgamePageData['galgame']
    intros: GalgamePageData['display']['intros']
  }>()

  const { t } = useLocaleText()
  const LANGUAGES = [
    { value: 'CHINESE_INTRO', label: t('galgame.intro.chinese'), lang: 'zh-CN' },
    { value: 'ORIGINAL_INTRO', label: t('common.originalText'), lang: 'ja' },
  ]
  const options = computed(() =>
    LANGUAGES.filter(item => props.intros.some(intro => intro.property === item.value)),
  )
  const selected = ref(options.value[0]?.value ?? 'CHINESE_INTRO')
  const current = computed(
    () => props.intros.find(intro => intro.property === selected.value)?.values[0] ?? null,
  )
  const lang = computed(() => LANGUAGES.find(item => item.value === selected.value)?.lang)
  const machine = computed(() => current.value?.code === 'MACHINE_TRANSLATION')
</script>

<template>
  <EntrySectionHead id="intro" :title="t('common.intro')">
    <template v-if="options.length > 1" #actions>
      <SegmentedControl
        v-model="selected"
        :options="options"
        size="sm"
        :aria-label="t('galgame.intro.language')"
      />
    </template>
  </EntrySectionHead>
  <LineClamp
    v-if="current"
    :key="selected"
    :lines="5"
    :expand-label="t('common.expand')"
    :collapse-label="t('common.collapse')"
  >
    <Text :lang="lang" class="leading-relaxed wrap-anywhere whitespace-pre-line"
      ><Center
        v-if="machine"
        inline
        as="span"
        data-nosnippet
        lang="zh-CN"
        class="me-2 h-lh align-top"
        ><Tag>{{ t('common.machineTranslation') }}</Tag></Center
      >{{ current.text }}</Text
    >
  </LineClamp>
  <WorkIntro v-else :edit-to="getRevisionEditPath('galgame', galgame.id)" />
</template>

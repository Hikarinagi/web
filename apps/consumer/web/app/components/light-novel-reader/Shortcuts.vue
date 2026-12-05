<script setup lang="ts">
  import {
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Dialog,
    Inline,
    Kbd,
    Text,
  } from '@hina-ui/vue'
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderShortcuts' })

  const { shell, settings } = useReader()
  const { shortcuts } = shell
  const mac = computed(() => import.meta.client && /Mac|iPhone|iPad/.test(navigator.platform))
  const { t } = useLocaleText()

  const rows = computed(() => {
    const command = mac.value ? '⌘' : 'Ctrl'
    const option = mac.value ? '⌥' : 'Alt'
    const space = t('lightNovelReader.shortcuts.space')
    const moves =
      settings.device.value.flow === 'scrolled'
        ? [
            { label: t('lightNovelReader.shortcuts.scroll'), keys: [['↓'], ['↑']] },
            {
              label: t('lightNovelReader.shortcuts.screen'),
              keys: [['PageDown'], [space], ['PageUp']],
            },
            { label: t('lightNovelReader.shortcuts.volumeEnds'), keys: [['Home'], ['End']] },
          ]
        : [
            { label: t('common.nextPage'), keys: [['→'], ['PageDown'], [space]] },
            { label: t('common.prevPage'), keys: [['←'], ['PageUp']] },
            { label: t('lightNovelReader.shortcuts.pageEnds'), keys: [['Home'], ['End']] },
          ]
    return [
      ...moves,
      { label: t('common.search'), keys: [[command, 'F']] },
      {
        label: t('lightNovelReader.shortcuts.searchResults'),
        keys: [['Enter'], ['Shift', 'Enter']],
      },
      { label: t('lightNovelReader.shortcuts.bookmark'), keys: [[command, 'D']] },
      { label: t('common.toc'), keys: [['T']] },
      { label: t('lightNovelReader.shortcuts.highlights'), keys: [['N']] },
      { label: t('common.reader.settings'), keys: [['S']] },
      { label: t('lightNovelReader.focus.label'), keys: [['F']] },
      { label: t('lightNovelReader.returnPosition'), keys: [[option, '←']] },
      { label: t('lightNovelReader.shortcuts.close'), keys: [['Esc']] },
      { label: t('lightNovelReader.shortcuts.list'), keys: [['?']] },
    ]
  })
</script>

<template>
  <Dialog v-model:open="shortcuts" :title="t('common.shortcuts')" size="md">
    <template #content>
      <DescriptionList orientation="horizontal">
        <template v-for="row in rows" :key="row.label">
          <DescriptionTerm>{{ row.label }}</DescriptionTerm>
          <DescriptionDetails>
            <Inline gap="sm" align="center" :wrap="false">
              <Inline
                v-for="(combo, index) in row.keys"
                :key="index"
                gap="xs"
                align="center"
                :wrap="false"
              >
                <template v-for="(key, step) in combo" :key="key">
                  <Text v-if="step" size="sm" tone="faint">+</Text>
                  <Kbd>{{ key }}</Kbd>
                </template>
              </Inline>
            </Inline>
          </DescriptionDetails>
        </template>
      </DescriptionList>
    </template>
  </Dialog>
</template>

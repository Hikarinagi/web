<script setup lang="ts">
  import { Button, Inline, Stack, Tag, Text, Textarea } from '@hina-ui/vue'
  import type {
    BackendNovelProject,
    BackendNovelSegment,
    BackendNovelTranslation,
  } from '~/features/workbench/workbench'

  const props = defineProps<{ project: BackendNovelProject; segment: BackendNovelSegment }>()
  const emit = defineEmits<{ changed: []; useText: [text: string] }>()
  const { t } = useLocaleText()

  const canProofread = computed(() => props.project.viewer_capabilities.includes('proofread'))
  const proofreading = ref<number | null>(null)
  const proofText = ref('')
  const busy = ref(false)

  function startProofread(item: BackendNovelTranslation) {
    proofreading.value = item.id
    proofText.value = item.proofread_text ?? item.text
  }

  async function select(item: BackendNovelTranslation) {
    busy.value = true
    try {
      await hikariRequest('/api/v3/novel-translations/{translation_id}/select', {
        method: 'POST',
        path: { translation_id: item.id },
      })
      emit('changed')
    } finally {
      busy.value = false
    }
  }

  async function saveProofread(item: BackendNovelTranslation, text: string | null) {
    busy.value = true
    try {
      await hikariRequest('/api/v3/novel-translations/{translation_id}/proofread', {
        method: 'PUT',
        path: { translation_id: item.id },
        body: { text },
      })
      proofreading.value = null
      emit('changed')
    } finally {
      busy.value = false
    }
  }
</script>

<template>
  <Text v-if="!segment.translations.length" size="sm" tone="muted">
    {{ t('workbench.novel.panel.noTranslations') }}
  </Text>
  <Stack v-else gap="none" class="divide-y divide-line">
    <Stack v-for="item in segment.translations" :key="item.id" gap="none">
      <Stack gap="xs" class="py-3">
        <Inline gap="xs" align="center">
          <UserName :user="item.user" :handle="false" class="text-sm" />
          <Tag v-if="item.selected" size="sm" tone="success">
            {{ t('workbench.novel.panel.select') }}
          </Tag>
          <Tag v-if="item.machine" size="sm" tone="warning" variant="outline">
            {{ t('workbench.quality.MACHINE') }}
          </Tag>
          <Tag v-else-if="item.from_machine" size="sm" tone="warning" variant="outline">{{
            t('workbench.novel.panel.machineEdited')
          }}</Tag>
        </Inline>
        <WorkbenchMarkupText :text="item.text" :tags="segment.tags" tagged />
        <Stack v-if="item.proofread_text && proofreading !== item.id" gap="none">
          <Text size="xs" tone="muted">{{ t('workbench.novel.panel.proof') }}</Text>
          <WorkbenchMarkupText :text="item.proofread_text" :tags="segment.tags" tagged />
        </Stack>
        <Stack v-if="proofreading === item.id" gap="xs">
          <Textarea
            v-model="proofText"
            :autosize="{ minRows: 2, maxRows: 8 }"
            :aria-label="t('workbench.novel.panel.proof')"
          />
          <Inline gap="xs" justify="end">
            <Button size="sm" variant="ghost" tone="neutral" @click="proofreading = null">{{
              t('common.cancel')
            }}</Button>
            <Button
              v-if="item.proofread_text"
              size="sm"
              variant="ghost"
              tone="danger"
              :disabled="busy"
              @click="saveProofread(item, null)"
            >
              {{ t('workbench.novel.panel.clearProof') }}
            </Button>
            <Button
              size="sm"
              :loading="busy"
              :disabled="!proofText.trim()"
              @click="saveProofread(item, proofText)"
            >
              {{ t('workbench.novel.panel.saveProof') }}
            </Button>
          </Inline>
        </Stack>
        <Inline v-else gap="xs">
          <Button
            size="sm"
            variant="ghost"
            @click="emit('useText', item.proofread_text ?? item.text)"
          >
            {{ t('workbench.novel.panel.quote') }}
          </Button>
          <template v-if="canProofread">
            <Button size="sm" variant="ghost" @click="startProofread(item)">
              {{ t('workbench.novel.panel.proofread') }}
            </Button>
            <Button
              v-if="!item.selected"
              size="sm"
              variant="ghost"
              :disabled="busy"
              @click="select(item)"
            >
              {{ t('workbench.novel.panel.select') }}
            </Button>
          </template>
        </Inline>
      </Stack>
    </Stack>
  </Stack>
</template>

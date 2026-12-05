<script setup lang="ts">
  import { Button, Inline, Tag, toast } from '@hina-ui/vue'
  import type { MessageKey } from '~~/i18n/keys'

  const props = defineProps<{
    kind: 'novel' | 'manga'
    project: {
      id: number
      mode: string
      status: string
      viewer_role: string | null
      viewer_reviewer: boolean
      viewer_capabilities: readonly string[]
      pending_changes?: boolean
      withdrawn_count?: number
    }
    blocker: string
    submitHint?: string
  }>()
  const emit = defineEmits<{ changed: [] }>()
  const { t } = useLocaleText()

  const COPY: Record<'novel' | 'manga', Record<string, MessageKey>> = {
    novel: {
      TRANSLATION: 'workbench.submit.novel.TRANSLATION',
      ENTRY: 'workbench.submit.novel.ENTRY',
      approve: 'workbench.submit.novel.approve',
    },
    manga: {
      TRANSLATION: 'workbench.submit.manga.TRANSLATION',
      UPLOAD: 'workbench.submit.manga.UPLOAD',
      approve: 'workbench.submit.manga.approve',
    },
  }

  const { confirm } = useHikariConfirm()
  const busy = ref(false)
  const rejectOpen = ref(false)
  const copy = (name: string) => {
    const key = COPY[props.kind][name]
    return key ? t(key) : undefined
  }
  const manage = computed(() => props.project.viewer_capabilities.includes('manage'))
  const owner = computed(() => props.project.viewer_role === 'OWNER')
  const editable = computed(() => ['DRAFT', 'ACTIVE', 'PUBLISHED'].includes(props.project.status))
  const shelved = computed(() => ['STALE', 'ARCHIVED'].includes(props.project.status))
  const published = computed(() => props.project.status === 'PUBLISHED')
  const settled = computed(() => published.value && props.project.pending_changes === false)
  const submitLabel = computed(() =>
    published.value ? t('workbench.submit.update') : t('workbench.guide.submit'),
  )
  const withdrawn = computed(() => (props.project.withdrawn_count ?? 0) >= 1)

  async function run(action: 'submit' | 'withdraw' | 'approve' | 'restore', done: string) {
    if (busy.value) return
    busy.value = true
    try {
      const request = { method: 'post' as const, path: { project_id: props.project.id } }
      const novel = props.kind === 'novel'
      if (action === 'submit') {
        await (novel
          ? hikariRequest('/api/v3/novel-projects/{project_id}/submit', request)
          : hikariRequest('/api/v3/manga-projects/{project_id}/submit', request))
      } else if (action === 'withdraw') {
        await (novel
          ? hikariRequest('/api/v3/novel-projects/{project_id}/withdraw', request)
          : hikariRequest('/api/v3/manga-projects/{project_id}/withdraw', request))
      } else if (action === 'approve') {
        await (novel
          ? hikariRequest('/api/v3/novel-projects/{project_id}/approve', request)
          : hikariRequest('/api/v3/manga-projects/{project_id}/approve', { ...request, body: {} }))
      } else {
        await (novel
          ? hikariRequest('/api/v3/novel-projects/{project_id}/restore', request)
          : hikariRequest('/api/v3/manga-projects/{project_id}/restore', request))
      }
      toast.success(done)
      emit('changed')
    } finally {
      busy.value = false
    }
  }

  function confirmSubmit() {
    confirm({
      title: submitLabel.value,
      description: props.submitHint ?? copy(props.project.mode) ?? '',
      confirmText: t('common.submit'),
      cancelText: t('common.cancel'),
      onConfirm: () => run('submit', t('workbench.submit.submitted')),
    })
  }

  function confirmApprove() {
    confirm({
      title: t('workbench.submit.approveTitle'),
      description: copy('approve') ?? '',
      confirmText: t('workbench.submit.approve'),
      cancelText: t('common.cancel'),
      onConfirm: () => run('approve', t('workbench.submit.approved')),
    })
  }
</script>

<template>
  <Inline gap="sm" align="center" :wrap="false">
    <template v-if="project.status === 'REVIEW'">
      <template v-if="project.viewer_reviewer">
        <Button size="sm" variant="soft" tone="danger" :disabled="busy" @click="rejectOpen = true">
          {{ t('workbench.project.reject.submit') }}
        </Button>
        <Button size="sm" :loading="busy" @click="confirmApprove">
          {{ t('workbench.submit.approve') }}
        </Button>
      </template>
      <Inline
        v-else-if="manage"
        v-tooltip="withdrawn ? t('workbench.submit.withdrawOnce') : null"
        as="span"
      >
        <Button
          size="sm"
          variant="soft"
          :loading="busy"
          :disabled="withdrawn"
          @click="run('withdraw', t('workbench.submit.withdrawn'))"
        >
          {{ t('workbench.submit.withdraw') }}
        </Button>
      </Inline>
    </template>
    <Button
      v-else-if="shelved && owner"
      size="sm"
      :loading="busy"
      @click="run('restore', t('common.restored'))"
    >
      {{ t('common.restore') }}
    </Button>
    <Tag
      v-else-if="settled"
      v-tooltip="t('workbench.submit.unchanged')"
      size="sm"
      tone="success"
      variant="soft"
    >
      {{ t('workbench.projectStatus.PUBLISHED') }}
    </Tag>
    <Inline v-else-if="manage && editable" v-tooltip="blocker || null" as="span">
      <Button size="sm" :loading="busy" :disabled="!!blocker" @click="confirmSubmit">
        {{ submitLabel }}
      </Button>
    </Inline>
    <WorkbenchProjectRejectDialog
      v-model:visible="rejectOpen"
      :kind="kind"
      :project-id="project.id"
      @rejected="emit('changed')"
    />
  </Inline>
</template>
